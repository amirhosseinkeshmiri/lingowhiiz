import { describe, expect, it } from "vitest";
import { parseEnvironment } from "../../../config/env";
import { sessionCookieName, sessionCookieOptions } from "./cookies";
import { createSmsProvider } from "./sms";
describe("authentication infrastructure", () => {
  const development = parseEnvironment({
    NODE_ENV: "test",
    OTP_HASH_SECRET: "test-secret-at-least-thirty-two-characters",
  });
  it("uses HttpOnly Lax development cookies", () =>
    expect(sessionCookieOptions(development)).toMatchObject({
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
    }));
  it("creates an isolated development SMS provider", () =>
    expect(createSmsProvider(development).name).toBe("development"));
  it("uses the host prefix and secure cookies in production", () => {
    const production = parseEnvironment({
      NODE_ENV: "production",
      APP_URL: "https://lingowhiiz.example",
      DATABASE_URL: "postgresql://localhost/app",
      OTP_HASH_SECRET: "production-secret-at-least-32-characters",
      SMS_PROVIDER: "production",
      MEDIA_STORAGE_PROVIDER: "disabled",
    });
    expect(sessionCookieName(production)).toBe("__Host-lingowhiiz_session");
    expect(sessionCookieOptions(production).secure).toBe(true);
  });
});
