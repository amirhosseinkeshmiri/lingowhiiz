import type { PlacementAttemptStatus } from "@prisma/client";

const transitions: Record<
  PlacementAttemptStatus,
  readonly PlacementAttemptStatus[]
> = {
  STARTED: ["IN_PROGRESS", "EXPIRED", "ABANDONED"],
  IN_PROGRESS: ["SUBMITTED", "EXPIRED", "ABANDONED"],
  SUBMITTED: ["COMPLETED", "REVIEW_PENDING"],
  REVIEW_PENDING: [],
  COMPLETED: [],
  EXPIRED: [],
  ABANDONED: [],
};

export const activeAttemptStatuses = ["STARTED", "IN_PROGRESS"] as const;
export const finalAttemptStatuses = [
  "REVIEW_PENDING",
  "COMPLETED",
  "EXPIRED",
  "ABANDONED",
] as const;

export function canTransitionAttempt(
  from: PlacementAttemptStatus,
  to: PlacementAttemptStatus,
) {
  return transitions[from].includes(to);
}

export function assertAttemptTransition(
  from: PlacementAttemptStatus,
  to: PlacementAttemptStatus,
) {
  if (!canTransitionAttempt(from, to))
    throw new Error(`Illegal placement attempt transition: ${from} -> ${to}`);
}

export function calculateExpiration(startedAt: Date, minutes: number | null) {
  return minutes === null
    ? null
    : new Date(startedAt.getTime() + minutes * 60_000);
}

export function isAttemptExpired(expiresAt: Date | null, now = new Date()) {
  return expiresAt !== null && expiresAt <= now;
}
