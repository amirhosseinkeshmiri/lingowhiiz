import type { ResponseCookie } from "next/dist/compiled/@edge-runtime/cookies";
import type {
  AppEnvironment,
  SessionCookieEnvironment,
} from "../../../config/env";

export function sessionCookieName(
  environment: SessionCookieEnvironment,
): string {
  return environment.nodeEnv === "production"
    ? `__Host-${environment.auth.cookieName.replace(/^__Host-/, "")}`
    : environment.auth.cookieName;
}
export function sessionCookieOptions(
  environment: AppEnvironment,
): Partial<ResponseCookie> {
  return {
    httpOnly: true,
    secure: environment.nodeEnv === "production",
    sameSite: "lax",
    path: "/",
    maxAge: environment.auth.sessionTtlSeconds,
  };
}
