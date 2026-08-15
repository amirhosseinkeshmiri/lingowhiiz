import { describe, expect, it } from "vitest";

import { redactMetadata } from "./logger";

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
});
