import "server-only";
import type { NextRequest } from "next/server";
import type { AppEnvironment } from "@/config/env";

const ipPattern = /^(?:\d{1,3}\.){3}\d{1,3}$|^[0-9a-f:]+$/i;
export function resolveClientIdentity(
  request: NextRequest,
  environment: AppEnvironment,
): string {
  if (environment.trustProxy === "loopback") {
    const forwarded = request.headers
      .get("x-forwarded-for")
      ?.split(",")[0]
      ?.trim();
    if (forwarded && ipPattern.test(forwarded) && forwarded.length <= 45)
      return forwarded;
  }
  return "untrusted-network";
}
