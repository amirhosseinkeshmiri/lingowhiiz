import { describe, expect, it } from "vitest";
import { safeReturnPath } from "./return-path";
describe("safe return paths", () => {
  it.each([
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "javascript:alert(1)",
    "\n/account",
  ])("rejects %s", (value) => expect(safeReturnPath(value)).toBe("/account"));
  it("keeps internal paths", () =>
    expect(safeReturnPath("/account?tab=profile")).toBe(
      "/account?tab=profile",
    ));
});
