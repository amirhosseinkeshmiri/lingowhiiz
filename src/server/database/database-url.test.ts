import { describe, expect, it } from "vitest";

import {
  assertDisposableTestDatabase,
  redactConnectionStrings,
} from "./database-url";

describe("database URL safety", () => {
  it("redacts PostgreSQL connection strings", () => {
    expect(
      redactConnectionStrings(
        "failure at postgresql://user:secret@db.example/app?sslmode=require",
      ),
    ).toBe("failure at [REDACTED_DATABASE_URL]");
  });

  it("accepts only clearly named local test databases", () => {
    expect(
      assertDisposableTestDatabase(
        "postgresql://local:local@127.0.0.1/lingowhiz_test",
      ).pathname,
    ).toBe("/lingowhiz_test");
    expect(() =>
      assertDisposableTestDatabase(
        "postgresql://local:local@example.com/lingowhiz_test",
      ),
    ).toThrow("Refusing database test operation");
    expect(() =>
      assertDisposableTestDatabase(
        "postgresql://local:local@localhost/lingowhiz",
      ),
    ).toThrow("Refusing database test operation");
  });
});
