import "server-only";

import { randomInt } from "node:crypto";

import { ValidationError } from "@/server/errors/app-error";

const WEIGHT_SCALE = 10_000;
const MAX_TOTAL_WEIGHT = 10_000_000 * WEIGHT_SCALE;

export type RewardCandidate = {
  id: string;
  isActive: boolean;
  weight: number;
  prize: { isActive: boolean; stock: number | null };
};

export function eligibleRewardCandidates<T extends RewardCandidate>(
  candidates: readonly T[],
) {
  return candidates.filter(
    (candidate) =>
      candidate.isActive &&
      candidate.prize.isActive &&
      (candidate.prize.stock === null || candidate.prize.stock > 0) &&
      Number.isFinite(candidate.weight) &&
      candidate.weight > 0,
  );
}

export function selectWeightedReward<T extends RewardCandidate>(
  candidates: readonly T[],
  randomBelow: (maximumExclusive: number) => number = randomInt,
): T {
  const eligible = eligibleRewardCandidates(candidates);
  const weighted = eligible.map((candidate) => ({
    candidate,
    units: Math.round(candidate.weight * WEIGHT_SCALE),
  }));
  if (!weighted.length || weighted.some(({ units }) => units <= 0))
    throw new ValidationError("هیچ جایزه واجد شرایطی برای گردونه وجود ندارد.");
  const total = weighted.reduce((sum, item) => sum + item.units, 0);
  if (!Number.isSafeInteger(total) || total > MAX_TOTAL_WEIGHT)
    throw new ValidationError("مجموع وزن جایزه‌ها معتبر نیست.");
  const draw = randomBelow(total);
  if (!Number.isInteger(draw) || draw < 0 || draw >= total)
    throw new ValidationError("منبع انتخاب تصادفی معتبر نیست.");
  let cursor = draw;
  for (const item of weighted) {
    if (cursor < item.units) return item.candidate;
    cursor -= item.units;
  }
  throw new ValidationError("انتخاب جایزه انجام نشد.");
}
