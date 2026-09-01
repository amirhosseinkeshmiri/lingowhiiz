import { describe, expect, it } from "vitest";

import {
  rewardWheelLabelLayout,
  rewardWheelSlicePath,
} from "./wheel-label-layout";

describe("reward wheel label geometry", () => {
  it.each([4, 5, 6, 7, 8, 9, 10, 11, 12])(
    "keeps every label inside a padded safe zone for %i segments",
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
        ).toBeCloseTo(layout.labelRadiusPercent, 2);
        expect(layout.labelRadiusPercent).toBeGreaterThan(
          layout.innerSafeRadiusPercent,
        );
        expect(layout.labelRadiusPercent).toBeLessThan(
          layout.outerSafeRadiusPercent,
        );
        expect(layout.safeAngularPadding).toBeGreaterThan(0);
        expect(layout.usableAngularSpan).toBeLessThan(segmentAngle);
        expect(layout.rotation).toBeGreaterThanOrEqual(-90);
        expect(layout.rotation).toBeLessThanOrEqual(90);
        expect(layout.maxWidthPercent).toBeGreaterThan(0);
        expect(layout.maxWidthPercent).toBeLessThanOrEqual(
          layout.availableChordPercent,
        );
        expect(layout.maxHeightPercent).toBeGreaterThan(0);
        expect(layout.maxLines).toBe(3);
        expect(Number.isFinite(layout.fontScale)).toBe(true);
      });
    },
  );

  it.each([5, 7, 9, 11])(
    "keeps odd-count labels symmetric and finite for %i segments",
    (segmentCount) => {
      const layouts = Array.from({ length: segmentCount }, (_, index) =>
        rewardWheelLabelLayout(index, segmentCount),
      );

      expect(
        new Set(layouts.map((layout) => layout.maxWidthPercent)).size,
      ).toBe(1);
      for (const layout of layouts) {
        expect(Object.values(layout).every(Number.isFinite)).toBe(true);
      }
    },
  );

  it.each([4, 5, 6, 7, 8, 9, 10, 11, 12])(
    "creates a valid SVG wedge for every one of %i slices",
    (segmentCount) => {
      for (let index = 0; index < segmentCount; index += 1) {
        const path = rewardWheelSlicePath(index, segmentCount);
        expect(path).toMatch(/^M 50 50 L /);
        expect(path).toContain(" A 50 50 ");
        expect(path).toMatch(/ Z$/);
        expect(path).not.toMatch(/NaN|Infinity/);
      }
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

  it("rejects invalid segment geometry", () => {
    expect(() => rewardWheelLabelLayout(0, 0)).toThrow(RangeError);
    expect(() => rewardWheelLabelLayout(5, 5)).toThrow(RangeError);
    expect(() => rewardWheelSlicePath(-1, 5)).toThrow(RangeError);
  });
});
