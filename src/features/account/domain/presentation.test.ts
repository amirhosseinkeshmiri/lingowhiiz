import { describe, expect, it } from "vitest";

import {
  boundedPage,
  isResumableAttempt,
  learnerContactStatusLabels,
  placementStatusLabels,
} from "./presentation";

describe("learner account presentation policy", () => {
  it("validates and bounds private history pages", () => {
    expect(boundedPage(undefined)).toBe(1);
    expect(boundedPage("0")).toBe(1);
    expect(boundedPage("wrong")).toBe(1);
    expect(boundedPage("8")).toBe(8);
    expect(boundedPage("9000")).toBe(1_000);
  });

  it("offers resume only for active, unexpired attempts", () => {
    const now = new Date("2026-08-11T10:00:00.000Z");
    expect(
      isResumableAttempt(
        {
          status: "IN_PROGRESS",
          expiresAt: new Date("2026-08-11T10:01:00.000Z"),
        },
        now,
      ),
    ).toBe(true);
    expect(
      isResumableAttempt(
        {
          status: "STARTED",
          expiresAt: new Date("2026-08-11T09:59:00.000Z"),
        },
        now,
      ),
    ).toBe(false);
    expect(
      isResumableAttempt({ status: "COMPLETED", expiresAt: null }, now),
    ).toBe(false);
  });

  it("provides localized learner-safe labels for every persisted state", () => {
    expect(Object.keys(placementStatusLabels)).toHaveLength(7);
    expect(Object.keys(learnerContactStatusLabels)).toHaveLength(7);
    expect(learnerContactStatusLabels.SPAM).toBe("بسته شده");
  });
});
