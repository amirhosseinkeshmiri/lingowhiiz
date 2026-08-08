import type { ContactStatus } from "@prisma/client";

import { ConflictError } from "@/server/errors/app-error";

export const contactStatusTransitions = {
  NEW: ["OPEN", "IN_PROGRESS", "RESOLVED", "SPAM", "ARCHIVED"],
  OPEN: ["IN_PROGRESS", "WAITING_FOR_USER", "RESOLVED", "SPAM", "ARCHIVED"],
  IN_PROGRESS: ["OPEN", "WAITING_FOR_USER", "RESOLVED", "SPAM", "ARCHIVED"],
  WAITING_FOR_USER: ["OPEN", "IN_PROGRESS", "RESOLVED", "SPAM", "ARCHIVED"],
  RESOLVED: ["OPEN", "ARCHIVED"],
  SPAM: ["OPEN", "ARCHIVED"],
  ARCHIVED: ["OPEN"],
} as const satisfies Record<ContactStatus, readonly ContactStatus[]>;

export function canTransitionContactStatus(
  current: ContactStatus,
  next: ContactStatus,
) {
  return (
    contactStatusTransitions[current] as readonly ContactStatus[]
  ).includes(next);
}

export function assertContactStatusTransition(
  current: ContactStatus,
  next: ContactStatus,
) {
  if (!canTransitionContactStatus(current, next))
    throw new ConflictError("تغییر وضعیت درخواست مجاز نیست.");
}

export function contactLifecycleTimestamps(
  current: ContactStatus,
  next: ContactStatus,
  now: Date,
  firstRespondedAt: Date | null,
) {
  return {
    firstRespondedAt:
      firstRespondedAt ??
      (next === "NEW" || next === "SPAM" || next === "ARCHIVED" ? null : now),
    ...(next === "RESOLVED"
      ? { resolvedAt: now }
      : current === "RESOLVED"
        ? { resolvedAt: null }
        : {}),
    ...(next === "SPAM"
      ? { spamMarkedAt: now }
      : current === "SPAM"
        ? { spamMarkedAt: null }
        : {}),
    ...(next === "ARCHIVED"
      ? { archivedAt: now }
      : current === "ARCHIVED"
        ? { archivedAt: null }
        : {}),
  };
}
