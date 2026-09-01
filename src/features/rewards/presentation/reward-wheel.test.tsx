import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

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
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([4, 5, 6, 7, 8, 9, 10, 11, 12])(
    "renders geometry-backed labels for %i segments",
    (segmentCount) => {
      const { container } = renderWheel(segmentCount);
      const labels = container.querySelectorAll(".reward-wheel__label");
      const slices = container.querySelectorAll(".reward-wheel__slice");

      expect(labels).toHaveLength(segmentCount);
      expect(slices).toHaveLength(segmentCount);
      for (const label of labels) {
        expect(label).toHaveAttribute("data-segment-start");
        expect(label).toHaveAttribute("data-segment-end");
        expect(label).toHaveAttribute("data-segment-midpoint");
        expect(label.getAttribute("style")).toContain("--reward-label-x:");
        expect(label.getAttribute("style")).toContain("--reward-label-width:");
        expect(label.getAttribute("style")).toContain("--reward-label-height:");
        expect(label.getAttribute("style")).toContain(
          "--reward-label-lines: 3",
        );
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
    expect(text?.parentElement?.getAttribute("style")).toContain(
      "--reward-label-lines: 3",
    );
  });

  it("keeps long prize names available to assistive technology", () => {
    const longPrize = "جلسه مشاوره تخصصی تعیین سطح";
    const { getByRole } = renderWheel(12, longPrize);

    expect(getByRole("list", { name: "جوایز گردونه" })).toHaveTextContent(
      longPrize,
    );
  });

  it("preserves the server-selected landing angle", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          result: {
            fulfillmentStatus: "PENDING",
            prizeDescription: null,
            prizeTitle: "جایزه سوم",
            segmentLabel: "جایزه ۳",
            segmentOrder: 2,
            spunAt: "2026-09-01T10:00:00.000Z",
            winning: true,
          },
        }),
      ),
    );
    const { container } = render(
      <RewardWheelExperience
        authenticated
        ctaLabel="چرخاندن گردونه"
        eligible
        helpText={null}
        initialResult={null}
        reason={null}
        segments={Array.from({ length: 5 }, (_, index) => ({
          icon: null,
          label: `جایزه ${index + 1}`,
          order: index,
        }))}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "چرخاندن گردونه" }));

    await waitFor(() =>
      expect(container.querySelector(".reward-wheel")).toHaveStyle({
        "--reward-rotation": "1980deg",
      }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "تبریک! شما برنده شدید" }),
      ).toBeVisible(),
    );
  });
});
