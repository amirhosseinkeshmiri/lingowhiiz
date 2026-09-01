import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RewardWheelExperience } from "./reward-wheel";

function renderWheel(segmentCount: number, firstLabel = "جایزه") {
  return render(
    <RewardWheelExperience
      authenticated={false}
      ctaLabel="چرخاندن گردونه"
      eligible={false}
      helpText={null}
      initialResult={null}
      reason="LOGIN_REQUIRED"
      segments={Array.from({ length: segmentCount }, (_, index) => ({
        icon: index === 0 ? "✦" : null,
        label: index === 0 ? firstLabel : `جایزه ${index + 1}`,
        order: index,
      }))}
    />,
  );
}

describe("RewardWheelExperience label layout", () => {
  it.each([4, 5, 6, 7, 8, 9, 10, 11, 12])(
    "renders geometry-backed labels for %i segments",
    (segmentCount) => {
      const { container } = renderWheel(segmentCount);
      const labels = container.querySelectorAll(".reward-wheel__label");

      expect(labels).toHaveLength(segmentCount);
      for (const label of labels) {
        expect(label).toHaveAttribute("data-segment-start");
        expect(label).toHaveAttribute("data-segment-end");
        expect(label).toHaveAttribute("data-segment-midpoint");
        expect(label.getAttribute("style")).toContain("--reward-label-x:");
        expect(label.getAttribute("style")).toContain("--reward-label-width:");
      }
    },
  );

  it("preserves an explicit multi-line prize as one centered text block", () => {
    const { container } = renderWheel(5, "مشاوره رایگان\nآیلتس");
    const text = container.querySelector(".reward-wheel__label-text");

    expect(text).toHaveTextContent("مشاوره رایگان آیلتس");
    expect(text?.textContent).toContain("\n");
    expect(text?.parentElement?.getAttribute("style")).toContain(
      "--reward-label-rotation:",
    );
  });
});
