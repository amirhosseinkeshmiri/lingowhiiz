import { describe, expect, it } from "vitest";
import {
  assertBootstrapDatabase,
  maskPhone,
  parseBootstrapArguments,
} from "./bootstrap-policy";
describe("super-administrator bootstrap policy", () => {
  it("normalizes its explicit phone and confirmation", () => {
    expect(
      parseBootstrapArguments(["--phone=09123456789", "--confirm"], "test"),
    ).toMatchObject({
      phoneNumber: "+989123456789",
      confirm: true,
      environment: "test",
    });
  });
  it.each([
    ["--phone=invalid", "--confirm"],
    ["--phone=09123456789"],
    ["09123456789"],
  ])("rejects unsafe arguments", (...arguments_) => {
    expect(() =>
      parseBootstrapArguments(arguments_ as string[], "test"),
    ).toThrow();
  });
  it("restricts local runs and confirms the exact production host", () => {
    const options = parseBootstrapArguments(
      ["--phone=09123456789", "--confirm"],
      "test",
    );
    expect(
      assertBootstrapDatabase("postgresql://local@127.0.0.1/app_test", options)
        .hostname,
    ).toBe("127.0.0.1");
    expect(() =>
      assertBootstrapDatabase("postgresql://remote.example/app_test", options),
    ).toThrow();
    const production = parseBootstrapArguments(
      [
        "--phone=09123456789",
        "--confirm",
        "--environment=production",
        "--confirm-host=db.example",
      ],
      "production",
    );
    expect(
      assertBootstrapDatabase("postgresql://owner@db.example/app", production)
        .hostname,
    ).toBe("db.example");
    expect(() =>
      assertBootstrapDatabase(
        "postgresql://owner@other.example/app",
        production,
      ),
    ).toThrow();
  });
  it("masks target phones", () =>
    expect(maskPhone("+989123456789")).toBe("+9891***789"));
});
