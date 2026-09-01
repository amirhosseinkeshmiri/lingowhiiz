import { describe, expect, it } from "vitest";

import {
  buildSecurityHeaders,
  configuredServerActionOrigins,
} from "../../../next.config";

function values(environment: "development" | "production") {
  return new Map(
    buildSecurityHeaders(environment).map(({ key, value }) => [key, value]),
  );
}

describe("HTTP security headers", () => {
  it("enforces a bounded production CSP and HTTPS-only transport policy", () => {
    const headers = values("production");
    const csp = headers.get("Content-Security-Policy") ?? "";

    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("upgrade-insecure-requests");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toMatch(/(?:^|\s)\*(?:;|\s|$)/);
    expect(headers.get("Strict-Transport-Security")).toBe("max-age=31536000");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
  });

  it("permits only development tooling directives outside production", () => {
    const headers = values("development");
    const csp = headers.get("Content-Security-Policy") ?? "";

    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain("ws: wss:");
    expect(headers.has("Strict-Transport-Security")).toBe(false);
  });

  it("allows Server Actions only from the configured public application host", () => {
    expect(configuredServerActionOrigins("https://lingowhiiz.example")).toEqual(
      ["lingowhiiz.example"],
    );
    expect(configuredServerActionOrigins("http://127.0.0.1:3000")).toEqual([
      "127.0.0.1:3000",
    ]);
    expect(configuredServerActionOrigins(undefined)).toEqual([]);
    expect(
      configuredServerActionOrigins("https://user:secret@example.com"),
    ).toEqual([]);
    expect(configuredServerActionOrigins("https://example.com/admin")).toEqual(
      [],
    );
  });
});
