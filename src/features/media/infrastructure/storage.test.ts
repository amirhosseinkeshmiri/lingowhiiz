import { describe, expect, it } from "vitest";

import { isValidLocalStorageKey } from "./storage";

describe("local media storage keys", () => {
  it("accepts only generated UUID image keys", () => {
    expect(
      isValidLocalStorageKey("123e4567-e89b-42d3-a456-426614174000.webp"),
    ).toBe(true);
  });

  it.each([
    "../secret.jpg",
    "%2e%2e%2fsecret.jpg",
    "%252e%252e%252fsecret.jpg",
    "/absolute.jpg",
    "..\\secret.jpg",
    "123e4567-e89b-42d3-a456-426614174000.jpg\u0000.png",
    "not-a-uuid.jpg",
    "123e4567-e89b-42d3-a456-426614174000.svg",
  ])("rejects traversal or unsupported key %s", (key) => {
    expect(isValidLocalStorageKey(key)).toBe(false);
  });
});
