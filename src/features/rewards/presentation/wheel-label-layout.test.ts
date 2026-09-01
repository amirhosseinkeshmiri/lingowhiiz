import { describe, expect, it } from "vitest";

import { rewardWheelLabelLayout } from "./wheel-label-layout";

describe("reward wheel label geometry", () => {
  it.each([4, 5, 6, 7, 8, 9, 10, 11, 12])(
    "centers labels on every midpoint for %i segments",
    (segmentCount) => {
      const segmentAngle = 360 / segmentCount;
      const layouts = Array.from({ length: segmentCount }, (_, index) =>
        rewardWheelLabelLayout(index, segmentCount),
      );

      expect(layouts).toHaveLength(segmentCount);
      layouts.forEach((layout, index) => {
        expect(layout.midpointAngle).toBeCloseTo(
          -90 + index * segmentAngle + segmentAngle / 2,
          3,
        );
        expect(layout.midpointAngle).toBeCloseTo(
          (layout.startAngle + layout.endAngle) / 2,
          2,
        );
        expect(
          Math.hypot(layout.xPercent - 50, layout.yPercent - 50),
        ).toBeCloseTo(36, 2);
        expect(layout.rotation).toBeGreaterThanOrEqual(-90);
        expect(layout.rotation).toBeLessThanOrEqual(90);
        expect(layout.maxWidthPercent).toBeGreaterThanOrEqual(14);
        expect(layout.maxWidthPercent).toBeLessThanOrEqual(24);
      });
    },
  );

  it("derives the five-segment positions from the actual wedge geometry", () => {
    expect(rewardWheelLabelLayout(0, 5)).toMatchObject({
      startAngle: -90,
      endAngle: -18,
      midpointAngle: -54,
    });
    expect(rewardWheelLabelLayout(4, 5)).toMatchObject({
      startAngle: 198,
      endAngle: 270,
      midpointAngle: 234,
    });
  });
});
