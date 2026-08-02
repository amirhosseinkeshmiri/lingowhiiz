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
});
