import "server-only";

import { randomUUID } from "node:crypto";
import type { AppEnvironment } from "../../../config/env";
import { ExternalServiceError } from "../../../server/errors/app-error";
import { createLogger, type Logger } from "../../../server/logging/logger";
import { isValidOtpCode } from "../domain/otp-policy";
import { normalizeIranianMobile } from "../domain/phone";

const MELIPAYAMAK_HOST = "console.melipayamak.com";
const MAX_RESPONSE_BYTES = 4_096;

export type SmsSendResult = {
  code: string;
  providerMessageId?: string;
  attempts: number;
};

export type SmsProviderInput = {
  phoneNumber: string;
  code?: string;
  expiresInSeconds: number;
  requestId?: string;
  signal: AbortSignal;
};

export interface SmsProvider {
  readonly name: string;
  readonly otpOrigin: "application" | "provider";
  sendOtp(input: SmsProviderInput): Promise<SmsSendResult>;
}

export class DevelopmentSmsProvider implements SmsProvider {
  readonly name = "development";
  readonly otpOrigin = "application";

  constructor(
    private readonly exposeOtp: boolean,
    private readonly sink?: (code: string) => void,
  ) {}

  async sendOtp(input: SmsProviderInput): Promise<SmsSendResult> {
    if (!input.code || !isValidOtpCode(input.code))
      throw new ExternalServiceError();
    if (this.exposeOtp)
      (this.sink ?? ((code) => process.stderr.write(`[LOCAL OTP] ${code}\n`)))(
        input.code,
      );
    return {
      code: input.code,
      providerMessageId: `dev-${randomUUID()}`,
      attempts: 1,
    };
  }
}

type SmsTransport = (
  input: string | URL,
  init?: RequestInit,
) => Promise<Response>;

type ProviderFailureCategory =
  | "configuration"
  | "timeout"
  | "network"
  | "http"
  | "response_too_large"
  | "invalid_response";

class ProviderFailure extends ExternalServiceError {
  constructor(
    readonly category: ProviderFailureCategory,
    readonly httpStatus?: number,
  ) {
    super();
  }
}

export function parseMeliPayamakEndpoint(value: string | undefined): URL {
  if (!value) throw new ProviderFailure("configuration");

  let endpoint: URL;
  try {
    endpoint = new URL(value);
  } catch {
    throw new ProviderFailure("configuration");
  }

  if (
    endpoint.protocol !== "https:" ||
    endpoint.hostname !== MELIPAYAMAK_HOST ||
    endpoint.username !== "" ||
    endpoint.password !== "" ||
    endpoint.hash !== "" ||
    endpoint.search !== "" ||
    endpoint.port !== ""
  )
    throw new ProviderFailure("configuration");

  return endpoint;
}

export function toMeliPayamakPhone(value: string): string {
  const normalized = normalizeIranianMobile(value);
  if (!normalized) throw new ProviderFailure("configuration");
  return `0${normalized.slice(3)}`;
}

async function readBoundedResponse(response: Response): Promise<string> {
  const contentLength = response.headers.get("content-length");
  if (
    contentLength !== null &&
    Number.isFinite(Number(contentLength)) &&
    Number(contentLength) > MAX_RESPONSE_BYTES
  )
    throw new ProviderFailure("response_too_large", response.status);

  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let body = "";

  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new ProviderFailure("response_too_large", response.status);
      }
      body += decoder.decode(chunk.value, { stream: true });
    }
    return body + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

function extractProviderCode(value: unknown): string {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    !("code" in value) ||
    typeof value.code !== "string" ||
    !isValidOtpCode(value.code)
  )
    throw new ProviderFailure("invalid_response");
  return value.code;
}

export class MeliPayamakSmsProvider implements SmsProvider {
  readonly name = "melipayamak";
  readonly otpOrigin = "provider";
  private readonly endpoint: URL;

  constructor(
    endpoint: string | undefined,
    private readonly transport: SmsTransport = fetch,
    private readonly logger: Logger = createLogger(),
  ) {
    this.endpoint = parseMeliPayamakEndpoint(endpoint);
  }

  async sendOtp(input: SmsProviderInput): Promise<SmsSendResult> {
    const startedAt = Date.now();
    try {
      const response = await this.transport(this.endpoint, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ to: toMeliPayamakPhone(input.phoneNumber) }),
        redirect: "error",
        signal: input.signal,
      });

      if (!response.ok) throw new ProviderFailure("http", response.status);

      const body = await readBoundedResponse(response);
      let payload: unknown;
      try {
        payload = JSON.parse(body);
      } catch {
        throw new ProviderFailure("invalid_response", response.status);
      }
      const code = extractProviderCode(payload);

      this.logger.info("sms_provider_request", {
        provider: this.name,
        operation: "otp.send",
        outcome: "success",
        httpStatus: response.status,
        durationMs: Date.now() - startedAt,
        requestId: input.requestId,
      });
      return { code, attempts: 1 };
    } catch (error) {
      const failure =
        error instanceof ProviderFailure
          ? error
          : new ProviderFailure(input.signal.aborted ? "timeout" : "network");
      this.logger.warn("sms_provider_request", {
        provider: this.name,
        operation: "otp.send",
        outcome: "failure",
        category: failure.category,
        ...(failure.httpStatus === undefined
          ? {}
          : { httpStatus: failure.httpStatus }),
        durationMs: Date.now() - startedAt,
        requestId: input.requestId,
      });
      throw failure;
    }
  }
}

export function createSmsProvider(
  environment: AppEnvironment,
  testSink?: (code: string) => void,
): SmsProvider {
  if (environment.sms.provider === "development") {
    if (environment.nodeEnv === "production")
      throw new Error("Development SMS provider is forbidden in production.");
    return new DevelopmentSmsProvider(
      environment.sms.exposeDevelopmentOtp,
      testSink,
    );
  }
  return new MeliPayamakSmsProvider(environment.sms.otpEndpoint);
}

export async function sendWithTimeout(
  provider: SmsProvider,
  input: Omit<SmsProviderInput, "signal">,
  timeoutMs: number,
): Promise<SmsSendResult> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const result = await Promise.race([
      provider.sendOtp({ ...input, signal: controller.signal }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new ExternalServiceError());
        }, timeoutMs);
      }),
    ]);
    if (!isValidOtpCode(result.code)) throw new ExternalServiceError();
    return result;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
