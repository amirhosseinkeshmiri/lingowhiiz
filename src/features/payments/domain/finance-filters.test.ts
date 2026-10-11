import { describe, expect, it } from "vitest";

import { financeDateBounds, parseFinanceFilters } from "./finance-filters";

describe("finance filters", () => {
  it("defaults to a safe 30-day Tehran range", () => {
    const result = parseFinanceFilters({}, new Date("2026-10-11T10:00:00Z"));
    expect(result).toMatchObject({
      from: "2026-09-12",
      to: "2026-10-11",
      page: 1,
    });
  });

  it("sanitizes invalid values and reversed dates", () => {
    const result = parseFinanceFilters(
      { from: "2026-11-01", to: "2026-10-01", type: "BOGUS", course: "no" },
      new Date("2026-10-11T10:00:00Z"),
    );
    expect(result).toMatchObject({
      from: "2026-09-12",
      to: "2026-10-11",
      type: "ALL",
    });
    expect(result.course).toBeUndefined();
  });

  it("uses an exclusive upper bound", () => {
    expect(financeDateBounds({ from: "2026-10-01", to: "2026-10-02" })).toEqual(
      {
        from: new Date("2026-10-01T00:00:00+03:30"),
        toExclusive: new Date("2026-10-03T00:00:00+03:30"),
      },
    );
  });
});
