import { describe, expect, it } from "vitest";

import { shouldShowFlyingBee } from "./flying-bee";

describe("shouldShowFlyingBee", () => {
  it.each(["/", "/about", "/courses", "/placement-test"])(
    "keeps the decoration on public browsing route %s",
    (pathname) => expect(shouldShowFlyingBee(pathname)).toBe(true),
  );

  it.each([
    "/login",
    "/account",
    "/account/profile",
    "/placement-test/start/german-a1",
    "/placement-test/attempts/attempt-id",
    "/placement-test/results/attempt-id",
  ])("removes the decoration from focus route %s", (pathname) =>
    expect(shouldShowFlyingBee(pathname)).toBe(false),
  );
});
