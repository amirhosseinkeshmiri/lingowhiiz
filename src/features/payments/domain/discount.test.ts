import { describe, expect, it } from "vitest";

import {
  assertDiscountIsUsable,
  calculateDiscount,
  normalizeDiscountCode,
} from "./discount";

describe("discounts", () => {
  it("normalizes and calculates integer Rial percentages by rounding down", () => {
    expect(normalizeDiscountCode(" welcome10 ")).toBe("WELCOME10");
    expect(
      calculateDiscount({
        originalAmountRial: 101n,
        type: "PERCENT",
        value: 10n,
      }),
    ).toEqual({ discountAmountRial: 10n, payableAmountRial: 91n });
  });
  it("clamps a fixed discount and supports 100 percent", () => {
    expect(
      calculateDiscount({
        originalAmountRial: 500n,
        type: "FIXED_RIAL",
        value: 900n,
      }).payableAmountRial,
    ).toBe(0n);
    expect(
      calculateDiscount({
        originalAmountRial: 500n,
        type: "PERCENT",
        value: 100n,
      }).payableAmountRial,
    ).toBe(0n);
  });
  it.each([0n, -1n, 101n])("rejects invalid percent %s", (value) => {
    expect(() =>
      calculateDiscount({ originalAmountRial: 500n, type: "PERCENT", value }),
    ).toThrow();
  });
  it("rejects inactive, future, and expired discounts", () => {
    const now = new Date("2026-01-02T00:00:00Z");
    expect(() =>
      assertDiscountIsUsable(
        { isActive: false, startsAt: null, expiresAt: null },
        now,
      ),
    ).toThrow("غیرفعال");
    expect(() =>
      assertDiscountIsUsable(
        { isActive: true, startsAt: new Date("2026-01-03Z"), expiresAt: null },
        now,
      ),
    ).toThrow("شروع");
    expect(() =>
      assertDiscountIsUsable(
        { isActive: true, startsAt: null, expiresAt: now },
        now,
      ),
    ).toThrow("پایان");
  });
});
