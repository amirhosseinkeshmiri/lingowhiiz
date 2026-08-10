import { describe, expect, it } from "vitest";

import { parseEnvironment, parsePublicEnvironment } from "./env";

describe("parseEnvironment", () => {
  it("provides safe development defaults", () => {
    const environment = parseEnvironment({
      NODE_ENV: "development",
      OTP_HASH_SECRET: "development-secret-at-least-32-characters",
    });

    expect(environment.appUrl.href).toBe("http://localhost:3000/");
    expect(environment.logLevel).toBe("debug");
  });

  it("fails closed when APP_URL is missing in production", () => {
    expect(() => parseEnvironment({ NODE_ENV: "production" })).toThrow(
      "Invalid environment configuration: APP_URL, DATABASE_URL, OTP_HASH_SECRET, SMS_PROVIDER, MEDIA_STORAGE_PROVIDER",
    );
  });

  it("does not expose invalid environment values in its error", () => {
    expect(() =>
      parseEnvironment({
        NODE_ENV: "production",
        APP_URL: "a-secret-invalid-value",
        DATABASE_URL: "postgresql://user:secret@localhost/database",
        OTP_HASH_SECRET: "production-secret-at-least-32-characters",
        SMS_PROVIDER: "production",
        MEDIA_STORAGE_PROVIDER: "disabled",
      }),
    ).toThrow("Invalid environment configuration: APP_URL");
  });

  it("rejects the development SMS provider and weak OTP secrets in production", () => {
    expect(() =>
      parseEnvironment({
        NODE_ENV: "production",
        APP_URL: "https://example.com",
        DATABASE_URL: "postgresql://localhost/app",
        OTP_HASH_SECRET: "short",
        MEDIA_STORAGE_PROVIDER: "disabled",
      }),
    ).toThrow(
      "Invalid environment configuration: OTP_HASH_SECRET, SMS_PROVIDER",
    );
  });

  it("accepts server-only PostgreSQL URLs without returning them in errors", () => {
    const environment = parseEnvironment({
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://user:secret@localhost/lingowhiz_test",
      DIRECT_URL: "",
    });
    expect(environment.databaseUrl).toContain("lingowhiz_test");
    expect(environment.directUrl).toBeUndefined();
    expect(() =>
      parseEnvironment({ NODE_ENV: "test", DATABASE_URL: "mysql://secret" }),
    ).toThrow("Invalid environment configuration: DATABASE_URL");
  });

  it("validates public build configuration without runtime-only secrets", () => {
    const environment = parsePublicEnvironment({
      NODE_ENV: "production",
      APP_URL: "https://lingowhiiz.example",
    });

    expect(environment.appUrl.href).toBe("https://lingowhiiz.example/");
    expect(environment.nodeEnv).toBe("production");
  });
});
