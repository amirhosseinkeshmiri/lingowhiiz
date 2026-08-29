import { describe, expect, it } from "vitest";

import { ValidationError } from "@/server/errors/app-error";

import { eligibleRewardCandidates, selectWeightedReward } from "./selection";

const candidate = (
  id: string,
  weight: number,
  overrides: Partial<{
    isActive: boolean;
    prizeActive: boolean;
    stock: number | null;
  }> = {},
) => ({
  id,
  weight,
  isActive: overrides.isActive ?? true,
  prize: {
    isActive: overrides.prizeActive ?? true,
    stock: overrides.stock ?? null,
  },
});

describe("weighted reward selection", () => {
  it("uses normalized weights with an injected deterministic draw", () => {
    const choices = [candidate("small", 1), candidate("large", 3)];
    expect(selectWeightedReward(choices, () => 0).id).toBe("small");
    expect(selectWeightedReward(choices, (maximum) => maximum - 1).id).toBe(
      "large",
    );
  });

  it("removes disabled segments, inactive prizes, and exhausted stock", () => {
    const choices = [
      candidate("disabled", 10, { isActive: false }),
      candidate("inactive-prize", 10, { prizeActive: false }),
      candidate("exhausted", 10, { stock: 0 }),
      candidate("available", 1, { stock: 1 }),
    ];
    expect(eligibleRewardCandidates(choices).map(({ id }) => id)).toEqual([
      "available",
    ]);
    expect(selectWeightedReward(choices, () => 0).id).toBe("available");
  });

  it.each([
    { choices: [] },
    { choices: [candidate("zero", 0)] },
    { choices: [candidate("negative", -1)] },
    { choices: [candidate("nan", Number.NaN)] },
  ])("rejects empty or invalid candidate set %#", ({ choices }) => {
    expect(() => selectWeightedReward(choices, () => 0)).toThrow(
      ValidationError,
    );
  });
});
