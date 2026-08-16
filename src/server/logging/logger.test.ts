import { describe, expect, it } from "vitest";

import { parseOperationalEnvironment } from "../../config/env";
import { createLogger, redactMetadata } from "./logger";

describe("redactMetadata", () => {
  it("redacts sensitive fields recursively", () => {
    expect(
      redactMetadata({
        requestId: "request-123",
        token: "secret-token",
        nested: { phone: "09120000000", result: "ok" },
      }),
    ).toEqual({
      requestId: "request-123",
      token: "[REDACTED]",
      nested: { phone: "[REDACTED]", result: "ok" },
    });
  });

  it("handles circular metadata safely", () => {
    const metadata: Record<string, unknown> = {};
    metadata.self = metadata;

    expect(redactMetadata(metadata)).toEqual({ self: "[Circular]" });
  });

  it("redacts every current credential and personal-content key family", () => {
    const sensitive = {
      Authorization: "Bearer raw",
      Cookie: "session=raw",
      sessionToken: "raw-session",
      otpCode: "123456",
      otpHashSecret: "raw-secret",
      DATABASE_URL: "postgresql://user:secret@host/db",
      DIRECT_URL: "postgresql://user:secret@host/db",
      smsApiKey: "raw-sms-key",
      SMS_OTP_ENDPOINT:
        "https://console.melipayamak.com/api/send/otp/test-placeholder-token",
      rateLimitToken: "raw-rate-token",
      phoneNumber: "+989121234567",
      emailAddress: "private@example.com",
      contactMessage: "private contact body",
      testimonialQuote: "private quote",
      articleBody: "private article",
      recipientHash: "private-recipient-hash",
    };

    expect(redactMetadata(sensitive)).toEqual(
      Object.fromEntries(
        Object.keys(sensitive).map((key) => [key, "[REDACTED]"]),
      ),
    );
  });

  it("adds non-secret deployment context to structured entries", () => {
    const entries: Readonly<Record<string, unknown>>[] = [];
    const logger = createLogger(
      (entry) => entries.push(entry),
      parseOperationalEnvironment({
        NODE_ENV: "test",
        APP_VERSION: "phase17-test",
      }),
    );

    logger.info("deployment_check", { requestId: "request-123" });

    expect(entries).toEqual([
      expect.objectContaining({
        level: "info",
        message: "deployment_check",
        environment: "test",
        version: "phase17-test",
        metadata: { requestId: "request-123" },
      }),
    ]);
  });
});
