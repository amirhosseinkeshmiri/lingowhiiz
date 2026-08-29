import { describe, expect, it } from "vitest";

import { serializeRewardResult } from "./spin-service";

describe("reward result serialization", () => {
  it("uses immutable snapshots without exposing identifiers, weights, or inventory", () => {
    const result = serializeRewardResult({
      segment: { sortOrder: 3 },
      segmentLabelSnapshot: "۱۰٪ تخفیف",
      prizeTitleSnapshot: "ده درصد تخفیف",
      prizeDescriptionSnapshot: "توضیح ثبت‌شده",
      prizeTypeSnapshot: "DISCOUNT_PERCENT",
      fulfillmentStatus: "AWARDED",
      spunAt: new Date("2026-08-29T12:00:00.000Z"),
    });
    expect(result).toEqual({
      segmentOrder: 3,
      segmentLabel: "۱۰٪ تخفیف",
      prizeTitle: "ده درصد تخفیف",
      prizeDescription: "توضیح ثبت‌شده",
      winning: true,
      fulfillmentStatus: "AWARDED",
      spunAt: "2026-08-29T12:00:00.000Z",
    });
    expect(result).not.toHaveProperty("id");
    expect(result).not.toHaveProperty("weight");
    expect(result).not.toHaveProperty("stock");
  });
});
