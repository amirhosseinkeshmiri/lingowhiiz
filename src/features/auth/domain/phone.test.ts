import { describe, expect, it } from "vitest";
import { normalizeIranianMobile } from "./phone";
describe("Iranian mobile normalization", () => {
  it.each([
    "09123456789",
    "989123456789",
    "+989123456789",
    "۰۹۱۲۳۴۵۶۷۸۹",
    "٠٩١٢٣٤٥٦٧٨٩",
    "0912 345 6789",
    "0912-345-6789",
  ])("normalizes %s", (value) =>
    expect(normalizeIranianMobile(value)).toBe("+989123456789"),
  );
  it.each([
    "",
    "08123456789",
    "0912345678",
    "091234567890",
    "+98912x456789",
    "+98(912)3456789",
    "00989123456789",
  ])("rejects %s", (value) => expect(normalizeIranianMobile(value)).toBeNull());
});
