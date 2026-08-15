import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";

import { parseEnvironment } from "@/config/env";

import { resolveClientIdentity } from "./client-network";

function environment(trustProxy: "false" | "loopback") {
  return parseEnvironment({ NODE_ENV: "test", TRUST_PROXY: trustProxy });
}

function request(forwarded?: string) {
  return new NextRequest("http://127.0.0.1", {
    headers: forwarded ? { "x-forwarded-for": forwarded } : {},
  });
}

describe("client network identity", () => {
  it("ignores spoofed forwarding headers by default", () => {
    expect(
      resolveClientIdentity(request("203.0.113.10"), environment("false")),
    ).toBe("untrusted-network");
  });

  it("accepts the first valid address only in explicit proxy mode", () => {
    expect(
      resolveClientIdentity(
        request("203.0.113.10, 127.0.0.1"),
        environment("loopback"),
      ),
    ).toBe("203.0.113.10");
  });

  it.each(["999.999.999.999", "unknown", "::::", ""])(
    "rejects malformed forwarded identity %s",
    (value) => {
      expect(
        resolveClientIdentity(request(value), environment("loopback")),
      ).toBe("untrusted-network");
    },
  );
});
