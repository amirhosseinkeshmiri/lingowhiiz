import { describe, expect, it } from "vitest";

import {
  parseEnvironment,
  parseOperationalEnvironment,
  parsePublicEnvironment,
  parseSessionCookieEnvironment,
} from "./env";

describe("parseEnvironment", () => {
  it("provides safe development defaults", () => {
    const environment = parseEnvironment({
      NODE_ENV: "development",
      OTP_HASH_SECRET: "development-secret-at-least-32-characters",
    });

    expect(environment.appUrl.href).toBe("http://localhost:3000/");
    expect(environment.logLevel).toBe("debug");
    expect(environment.media).toMatchObject({
      provider: "filesystem",
      storageRoot: ".media-development",
      publicBasePath: "/media",
    });
    expect(
      parsePublicEnvironment({ NODE_ENV: "test" }).publicBranchesEnabled,
    ).toBe(false);
  });

  it("fails closed when APP_URL is missing in production", () => {
    expect(() => parseEnvironment({ NODE_ENV: "production" })).toThrow(
      "Invalid environment configuration: APP_URL, DATABASE_URL, OTP_HASH_SECRET, SMS_PROVIDER",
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

  it("validates health and logging configuration without domain secrets", () => {
    expect(
      parseOperationalEnvironment({
        NODE_ENV: "production",
        APP_VERSION: "phase17-test",
      }),
    ).toEqual({
      nodeEnv: "production",
      logLevel: "info",
      appVersion: "phase17-test",
    });
  });

  it("resolves session cookie identity without unrelated domain configuration", () => {
    expect(
      parseSessionCookieEnvironment({
        NODE_ENV: "production",
        AUTH_COOKIE_NAME: "lingowhiiz_session",
      }),
    ).toEqual({
      nodeEnv: "production",
      auth: { cookieName: "lingowhiiz_session" },
    });
  });

  it("keeps the SMS OTP endpoint server-only and deferred to SMS runtime", () => {
    const endpoint =
      "https://console.melipayamak.com/api/send/otp/test-placeholder-token";
    expect(
      parseEnvironment({ NODE_ENV: "test" }).sms.otpEndpoint,
    ).toBeUndefined();
    expect(
      parseEnvironment({ NODE_ENV: "test", SMS_OTP_ENDPOINT: endpoint }).sms
        .otpEndpoint,
    ).toBe(endpoint);
  });

  it("rejects unsafe application origins, cookie names, and whitespace secrets", () => {
    expect(() =>
      parsePublicEnvironment({
        NODE_ENV: "production",
        APP_URL: "http://lingowhiiz.example",
      }),
    ).toThrow("Invalid environment configuration: APP_URL");
    expect(() =>
      parseEnvironment({
        NODE_ENV: "test",
        APP_URL: "javascript:alert(1)",
        AUTH_COOKIE_NAME: "invalid cookie",
      }),
    ).toThrow("Invalid environment configuration: APP_URL, AUTH_COOKIE_NAME");
    expect(() =>
      parseEnvironment({
        NODE_ENV: "development",
        OTP_HASH_SECRET: " ".repeat(40),
      }),
    ).toThrow("Invalid environment configuration: OTP_HASH_SECRET");
  });

  it("fails closed when the unimplemented shared limiter is selected", () => {
    expect(() =>
      parseEnvironment({
        NODE_ENV: "test",
        RATE_LIMIT_PROVIDER: "shared",
        RATE_LIMIT_URL: "https://rate-limit.example",
        RATE_LIMIT_TOKEN: "secret",
      }),
    ).toThrow("Invalid environment configuration: RATE_LIMIT_PROVIDER");
  });

  it.each(["/tmp/media", "../media", "nested/../../media", "C:\\media"])(
    "rejects unsafe local media directory %s",
    (directory) => {
      expect(() =>
        parseEnvironment({
          NODE_ENV: "test",
          MEDIA_LOCAL_DIRECTORY: directory,
        }),
      ).toThrow("Invalid environment configuration: MEDIA_LOCAL_DIRECTORY");
    },
  );

  it("enables a configured production persistent disk and fails closed without a root", () => {
    const base = {
      NODE_ENV: "production",
      APP_URL: "https://lingowhiiz.example",
      DATABASE_URL: "postgresql://localhost/app",
      OTP_HASH_SECRET: "production-secret-at-least-32-characters",
      SMS_PROVIDER: "production",
      MEDIA_STORAGE_PROVIDER: "filesystem",
    } as const;
    expect(parseEnvironment(base).media).toEqual({
      provider: "filesystem",
      publicBasePath: "/media",
      maxFileSizeBytes: 20_000_000,
    });
    expect(
      parseEnvironment({
        ...base,
        MEDIA_STORAGE_ROOT: "/data/lingowhiiz-media",
        MEDIA_PUBLIC_BASE_PATH: "/media",
      }).media,
    ).toMatchObject({
      provider: "filesystem",
      storageRoot: "/data/lingowhiiz-media",
      publicBasePath: "/media",
    });
    expect(() =>
      parseEnvironment({ ...base, MEDIA_STORAGE_ROOT: "/tmp/media" }),
    ).toThrow("Invalid environment configuration: MEDIA_STORAGE_ROOT");
  });

  it("requires a complete S3 contract and accepts a production-safe one", () => {
    expect(() =>
      parseEnvironment({ NODE_ENV: "test", MEDIA_STORAGE_PROVIDER: "s3" }),
    ).toThrow("MEDIA_S3_ENDPOINT");

    const environment = parseEnvironment({
      NODE_ENV: "production",
      APP_URL: "https://lingowhiiz.example",
      DATABASE_URL: "postgresql://localhost/app",
      OTP_HASH_SECRET: "production-secret-at-least-32-characters",
      SMS_PROVIDER: "production",
      MEDIA_STORAGE_PROVIDER: "s3",
      MEDIA_S3_ENDPOINT: "https://objects.example",
      MEDIA_S3_REGION: "auto",
      MEDIA_S3_BUCKET: "lingowhiiz-media",
      MEDIA_S3_ACCESS_KEY_ID: "access-key",
      MEDIA_S3_SECRET_ACCESS_KEY: "secret-key",
      MEDIA_PUBLIC_BASE_URL: "https://media.example/assets",
    });
    expect(environment.media.s3).toMatchObject({
      region: "auto",
      bucket: "lingowhiiz-media",
    });
  });
});
