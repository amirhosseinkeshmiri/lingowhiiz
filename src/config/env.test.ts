import { describe, expect, it } from "vitest";

import { parseEnvironment } from "./env";

describe("parseEnvironment", () => {
  it("provides safe development defaults", () => {
    const environment = parseEnvironment({ NODE_ENV: "development" });

    expect(environment.appUrl.href).toBe("http://localhost:3000/");
    expect(environment.logLevel).toBe("debug");
  });

  it("fails closed when APP_URL is missing in production", () => {
    expect(() => parseEnvironment({ NODE_ENV: "production" })).toThrow(
      "Invalid environment configuration: APP_URL, DATABASE_URL",
    );
  });

  it("does not expose invalid environment values in its error", () => {
    expect(() =>
      parseEnvironment({
        NODE_ENV: "production",
        APP_URL: "a-secret-invalid-value",
        DATABASE_URL: "postgresql://user:secret@localhost/database",
      }),
    ).toThrow("Invalid environment configuration: APP_URL");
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
});
