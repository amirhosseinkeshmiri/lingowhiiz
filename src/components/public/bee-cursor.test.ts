import { describe, expect, it } from "vitest";

import { shouldShowBeeCursor } from "./bee-cursor";

describe("shouldShowBeeCursor", () => {
  it.each(["/", "/about", "/courses", "/placement-test"])(
    "keeps the cursor on public browsing route %s",
    (pathname) => expect(shouldShowBeeCursor(pathname)).toBe(true),
  );

  it.each([
    "/login",
    "/account",
    "/account/profile",
    "/placement-test/start/german-a1",
    "/placement-test/attempts/attempt-id",
    "/placement-test/results/attempt-id",
  ])("removes the cursor from focus route %s", (pathname) =>
    expect(shouldShowBeeCursor(pathname)).toBe(false),
  );
});
