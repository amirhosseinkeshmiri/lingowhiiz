import { describe, expect, it } from "vitest";

import { learnerProfileSchema } from "./profile";

describe("learner profile validation", () => {
  it("accepts and trims common Persian first and last names", () => {
    expect(
      learnerProfileSchema.parse({
        firstName: "  امیر  ",
        lastName: "  کشمیری نژاد  ",
      }),
    ).toEqual({ firstName: "امیر", lastName: "کشمیری نژاد" });
    expect(
      learnerProfileSchema.parse({
        firstName: "محمد‌رضا",
        lastName: "حسینی-نیا",
      }),
    ).toEqual({ firstName: "محمد‌رضا", lastName: "حسینی-نیا" });
  });

  it("allows empty transitional fields", () => {
    expect(
      learnerProfileSchema.parse({ firstName: "", lastName: "   " }),
    ).toEqual({ firstName: null, lastName: null });
  });

  it.each([
    ["digits", "امیر2"],
    ["HTML", "<امیر>"],
    ["URL", "https://مثال.ir"],
    ["emoji", "امیر😀"],
    ["punctuation", "امیر!!!"],
    ["Latin", "Amir"],
    ["oversized", "ا".repeat(61)],
  ])("rejects %s in a Persian name", (_case, value) => {
    expect(
      learnerProfileSchema.safeParse({
        firstName: value,
        lastName: "کشمیری",
      }).success,
    ).toBe(false);
  });

  it("rejects profile mass assignment", () => {
    expect(
      learnerProfileSchema.safeParse({
        firstName: "امیر",
        lastName: "کشمیری",
        phoneNumber: "+989121234567",
        role: "administrator",
        userId: "11111111-1111-4111-8111-111111111111",
      }).success,
    ).toBe(false);
  });
});
