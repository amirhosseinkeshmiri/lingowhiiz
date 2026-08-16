import { describe, expect, it, vi } from "vitest";
import { parseEnvironment } from "../../../config/env";
import type { Logger } from "../../../server/logging/logger";
import {
  createSmsProvider,
  MeliPayamakSmsProvider,
  parseMeliPayamakEndpoint,
  sendWithTimeout,
  toMeliPayamakPhone,
  type SmsProvider,
} from "./sms";

const testEndpoint =
  "https://console.melipayamak.com/api/send/otp/test-placeholder-token";

function silentLogger(entries: unknown[] = []): Logger {
  return {
    debug: vi.fn((message, metadata) => entries.push({ message, metadata })),
    info: vi.fn((message, metadata) => entries.push({ message, metadata })),
    warn: vi.fn((message, metadata) => entries.push({ message, metadata })),
    error: vi.fn((message, metadata) => entries.push({ message, metadata })),
  };
}

function providerInput() {
  return {
    phoneNumber: "+989123456789",
    expiresInSeconds: 300,
    requestId: "request-test",
    signal: new AbortController().signal,
  };
}

describe("MeliPayamak SMS provider", () => {
  it("converts only normalized Iranian mobile numbers to provider format", () => {
    expect(toMeliPayamakPhone("+989123456789")).toBe("09123456789");
    expect(toMeliPayamakPhone("۰۹۱۲۳۴۵۶۷۸۹")).toBe("09123456789");
    expect(() => toMeliPayamakPhone("+12025550123")).toThrow();
  });

  it("accepts only the exact credential-bearing HTTPS provider origin", () => {
    expect(parseMeliPayamakEndpoint(testEndpoint).href).toBe(testEndpoint);
    for (const endpoint of [
      undefined,
      "http://console.melipayamak.com/api/send/otp/test-placeholder-token",
      "https://example.com/api/send/otp/test-placeholder-token",
      "https://user:pass@console.melipayamak.com/api/send/otp/test-placeholder-token",
      `${testEndpoint}#fragment`,
      `${testEndpoint}?target=private`,
      "https://console.melipayamak.com:444/api/send/otp/test-placeholder-token",
    ]) {
      expect(() => parseMeliPayamakEndpoint(endpoint)).toThrow();
    }
  });

  it("posts the documented JSON body without sending an application OTP", async () => {
    const transport = vi.fn(
      async (requestUrl: string | URL, requestInit?: RequestInit) => {
        void requestUrl;
        void requestInit;
        return Response.json({ code: "3741437410", status: "ok" });
      },
    );
    const provider = new MeliPayamakSmsProvider(
      testEndpoint,
      transport,
      silentLogger(),
    );

    await expect(provider.sendOtp(providerInput())).resolves.toEqual({
      code: "3741437410",
      attempts: 1,
    });
    expect(transport).toHaveBeenCalledOnce();
    const [url, init] = transport.mock.calls[0]!;
    expect(url).toBeInstanceOf(URL);
    expect((url as URL).href).toBe(testEndpoint);
    expect(init).toMatchObject({
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ to: "09123456789" }),
      redirect: "error",
    });
    expect(init).not.toHaveProperty("agent");
    expect(init).not.toHaveProperty("dispatcher");
  });

  it.each([
    ["arbitrary HTML", "<html>error</html>"],
    ["malformed JSON", "{"],
    ["missing code", JSON.stringify({ status: "failed" })],
    ["empty code", JSON.stringify({ code: "" })],
    ["whitespace code", JSON.stringify({ code: "      " })],
    ["nonnumeric code", JSON.stringify({ code: "ABC123" })],
    ["short code", JSON.stringify({ code: "12345" })],
    ["excessive code", JSON.stringify({ code: "1234567890123" })],
    ["array payload", JSON.stringify([{ code: "123456" }])],
  ])("fails closed for %s", async (_name, body) => {
    const provider = new MeliPayamakSmsProvider(
      testEndpoint,
      async () => new Response(body, { status: 200 }),
      silentLogger(),
    );
    await expect(provider.sendOtp(providerInput())).rejects.toMatchObject({
      code: "EXTERNAL_SERVICE_ERROR",
      expose: false,
    });
  });

  it("fails closed for HTTP errors and bounded-response violations", async () => {
    const httpFailure = new MeliPayamakSmsProvider(
      testEndpoint,
      async () => new Response("unavailable", { status: 503 }),
      silentLogger(),
    );
    await expect(httpFailure.sendOtp(providerInput())).rejects.toMatchObject({
      code: "EXTERNAL_SERVICE_ERROR",
    });

    const oversized = new MeliPayamakSmsProvider(
      testEndpoint,
      async () =>
        new Response("{}", {
          status: 200,
          headers: { "content-length": "4097" },
        }),
      silentLogger(),
    );
    await expect(oversized.sendOtp(providerInput())).rejects.toMatchObject({
      code: "EXTERNAL_SERVICE_ERROR",
    });

    const streamedOversized = new MeliPayamakSmsProvider(
      testEndpoint,
      async () => new Response("x".repeat(4_097), { status: 200 }),
      silentLogger(),
    );
    await expect(
      streamedOversized.sendOtp(providerInput()),
    ).rejects.toMatchObject({ code: "EXTERNAL_SERVICE_ERROR" });
  });

  it("wraps network failures without retaining transport error secrets", async () => {
    const entries: unknown[] = [];
    const provider = new MeliPayamakSmsProvider(
      testEndpoint,
      async () => {
        throw new Error(`connection failed for ${testEndpoint}`);
      },
      silentLogger(entries),
    );
    const error = await provider
      .sendOtp(providerInput())
      .catch((caught) => caught);
    expect(error).toMatchObject({
      code: "EXTERNAL_SERVICE_ERROR",
      expose: false,
    });
    expect(JSON.stringify(error)).not.toContain("test-placeholder-token");
    expect(JSON.stringify(entries)).not.toContain("test-placeholder-token");
  });

  it("aborts a provider request at the configured timeout", async () => {
    let aborted = false;
    const provider: SmsProvider = {
      name: "timeout-test",
      otpOrigin: "provider",
      async sendOtp(input) {
        return await new Promise((_, reject) => {
          input.signal.addEventListener("abort", () => {
            aborted = true;
            reject(new Error("aborted"));
          });
        });
      },
    };
    await expect(
      sendWithTimeout(
        provider,
        {
          phoneNumber: "+989123456789",
          expiresInSeconds: 300,
          requestId: "request-timeout",
        },
        10,
      ),
    ).rejects.toMatchObject({ code: "EXTERNAL_SERVICE_ERROR" });
    expect(aborted).toBe(true);
  });

  it("does not place endpoint, phone, or OTP material in operational logs", async () => {
    const entries: unknown[] = [];
    const provider = new MeliPayamakSmsProvider(
      testEndpoint,
      async () => Response.json({ code: "3741437410", status: "ok" }),
      silentLogger(entries),
    );
    await provider.sendOtp(providerInput());
    const serialized = JSON.stringify(entries);
    expect(serialized).not.toContain(testEndpoint);
    expect(serialized).not.toContain("test-placeholder-token");
    expect(serialized).not.toContain("+989123456789");
    expect(serialized).not.toContain("09123456789");
    expect(serialized).not.toContain("3741437410");
  });

  it("requires endpoint configuration only when production SMS is exercised", () => {
    const development = parseEnvironment({ NODE_ENV: "test" });
    expect(createSmsProvider(development).name).toBe("development");

    const production = parseEnvironment({
      NODE_ENV: "production",
      APP_URL: "https://lingowhiiz.example",
      DATABASE_URL: "postgresql://localhost/app",
      OTP_HASH_SECRET: "production-secret-at-least-32-characters",
      SMS_PROVIDER: "production",
      SMS_OTP_ENDPOINT: testEndpoint,
      MEDIA_STORAGE_PROVIDER: "disabled",
    });
    expect(createSmsProvider(production).name).toBe("melipayamak");

    const missingEndpoint = parseEnvironment({
      NODE_ENV: "production",
      APP_URL: "https://lingowhiiz.example",
      DATABASE_URL: "postgresql://localhost/app",
      OTP_HASH_SECRET: "production-secret-at-least-32-characters",
      SMS_PROVIDER: "production",
      MEDIA_STORAGE_PROVIDER: "disabled",
    });
    expect(() => createSmsProvider(missingEndpoint)).toThrow();
  });
});
