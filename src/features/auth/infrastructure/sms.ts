import "server-only";
import { randomUUID } from "node:crypto";
import type { AppEnvironment } from "../../../config/env";
import { ExternalServiceError } from "../../../server/errors/app-error";

export type SmsSendResult = { providerMessageId?: string; attempts: number };
export interface SmsProvider {
  readonly name: string;
  sendOtp(input: {
    phoneNumber: string;
    code: string;
    expiresInSeconds: number;
    requestId?: string;
  }): Promise<SmsSendResult>;
}

export class DevelopmentSmsProvider implements SmsProvider {
  readonly name = "development";
  constructor(
    private readonly exposeOtp: boolean,
    private readonly sink?: (code: string) => void,
  ) {}
  async sendOtp(input: { code: string }): Promise<SmsSendResult> {
    if (this.exposeOtp)
      (this.sink ?? ((code) => process.stderr.write(`[LOCAL OTP] ${code}\n`)))(
        input.code,
      );
    return { providerMessageId: `dev-${randomUUID()}`, attempts: 1 };
  }
}

export class ProductionSmsPlaceholder implements SmsProvider {
  readonly name = "production-unconfigured";
  async sendOtp(): Promise<never> {
    throw new ExternalServiceError();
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
  return new ProductionSmsPlaceholder();
}

export async function sendWithTimeout(
  provider: SmsProvider,
  input: Parameters<SmsProvider["sendOtp"]>[0],
  timeoutMs: number,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      provider.sendOtp(input),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new ExternalServiceError()), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
