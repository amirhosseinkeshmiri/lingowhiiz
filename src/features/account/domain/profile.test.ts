import { describe, expect, it } from "vitest";

import { learnerProfileSchema } from "./profile";

describe("learner profile validation", () => {
  it("normalizes the one editable persisted profile field", () => {
    expect(
      learnerProfileSchema.parse({ displayName: "  نام   یادگیرنده  " }),
    ).toEqual({ displayName: "نام یادگیرنده" });
  });

  it("rejects missing, short, oversized, and extra profile fields", () => {
    expect(learnerProfileSchema.safeParse({ displayName: "ا" }).success).toBe(
      false,
    );
    expect(
      learnerProfileSchema.safeParse({ displayName: "الف".repeat(121) })
        .success,
    ).toBe(false);
    expect(
      learnerProfileSchema.safeParse({
        displayName: "نام معتبر",
        phoneNumber: "+989121234567",
      }).success,
    ).toBe(false);
  });
});
