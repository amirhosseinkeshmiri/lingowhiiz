import "server-only";
import { isIP } from "node:net";
import type { NextRequest } from "next/server";
import type { AppEnvironment } from "@/config/env";

export function resolveClientIdentity(
  request: NextRequest,
  environment: AppEnvironment,
): string {
  if (environment.trustProxy === "loopback") {
    const forwarded = request.headers
      .get("x-forwarded-for")
      ?.split(",")[0]
      ?.trim();
    if (forwarded && forwarded.length <= 45 && isIP(forwarded) !== 0)
      return forwarded;
  }
  return "untrusted-network";
}
