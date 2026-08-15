import { describe, expect, it } from "vitest";
import { safeReturnPath } from "./return-path";
describe("safe return paths", () => {
  it.each([
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "///evil.test",
    "/%2f%2fevil.test",
    "/%5cevil.test",
    "/%252f%252fevil.test",
    "/%0d%0aLocation:https://evil.test",
    "javascript:alert(1)",
    "\n/account",
    "/\u0000account",
  ])("rejects %s", (value) => expect(safeReturnPath(value)).toBe("/account"));
  it("keeps internal paths", () =>
    expect(safeReturnPath("/account?tab=profile")).toBe(
      "/account?tab=profile",
    ));
});
