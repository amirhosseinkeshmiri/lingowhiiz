import "server-only";

import type { PrismaClient } from "@prisma/client";

import { getEnvironment } from "@/config/env";
import { rateLimiter } from "@/features/auth/infrastructure/rate-limit";
import { ConflictError } from "@/server/errors/app-error";

import {
  contactDeduplicationHash,
  contactRateLimitKeys,
} from "../domain/abuse";
import type { PublicContactInput } from "../domain/validation";

const duplicateWindowMs = 5 * 60 * 1_000;
const limits = {
  phone: [5, 900],
  network: [60, 900],
  user: [10, 900],
  global: [300, 60],
} as const;

export async function applyContactSubmissionLimits(input: {
  phoneNumber: string;
  networkIdentity: string;
  userId?: string | null;
}) {
  const environment = getEnvironment();
  const keys = contactRateLimitKeys({
    ...input,
    secret: environment.auth.otpHashSecret,
  });
  await Promise.all([
    rateLimiter.consume(`contact:phone:${keys.phone}`, ...limits.phone),
    rateLimiter.consume(`contact:network:${keys.network}`, ...limits.network),
    ...(keys.user
      ? [rateLimiter.consume(`contact:user:${keys.user}`, ...limits.user)]
      : []),
    rateLimiter.consume("contact:global", ...limits.global),
  ]);
}

export async function createContactSubmission(input: {
  prisma: PrismaClient;
  data: PublicContactInput;
  userId?: string | null;
  networkIdentity: string;
  requestId: string;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  await applyContactSubmissionLimits({
    phoneNumber: input.data.phoneNumber,
    networkIdentity: input.networkIdentity,
    ...(input.userId ? { userId: input.userId } : {}),
  });
  const deduplicationHash = contactDeduplicationHash({
    phoneNumber: input.data.phoneNumber,
    subject: input.data.subject,
    message: input.data.message,
    secret: getEnvironment().auth.otpHashSecret,
  });

  return input.prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.data.phoneNumber}, 0))::text AS lock`;
    const duplicate = await tx.contactSubmission.findFirst({
      where: {
        deduplicationHash,
        submittedAt: { gte: new Date(now.getTime() - duplicateWindowMs) },
      },
      select: { id: true },
    });
    if (duplicate) return { duplicate: true } as const;

    const course = input.data.courseId
      ? await tx.course.findFirst({
          where: { id: input.data.courseId, status: "PUBLISHED" },
          select: { id: true, title: true },
        })
      : null;
    if (input.data.courseId && !course)
      throw new ConflictError("دوره انتخاب‌شده در دسترس نیست.");

    const submission = await tx.contactSubmission.create({
      data: {
        userId: input.userId ?? null,
        fullName: input.data.fullName,
        normalizedPhoneNumber: input.data.phoneNumber,
        normalizedEmail: input.data.email,
        subject: input.data.subject,
        message: input.data.message,
        preferredContactMethod: input.data.preferredContactMethod,
        courseId: course?.id ?? null,
        courseTitleSnapshot: course?.title ?? null,
        sourcePage: input.data.sourcePage,
        utmSource: input.data.utmSource,
        utmMedium: input.data.utmMedium,
        utmCampaign: input.data.utmCampaign,
        utmTerm: input.data.utmTerm,
        utmContent: input.data.utmContent,
        deduplicationHash,
        submittedAt: now,
        statusHistory: { create: { newStatus: "NEW", createdAt: now } },
      },
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: input.userId ?? null,
        action: "contact.submitted",
        entityType: "ContactSubmission",
        entityId: submission.id,
        requestId: input.requestId,
        metadata: {
          authenticated: Boolean(input.userId),
          relatedCourse: Boolean(course),
        },
      },
    });
    return { duplicate: false } as const;
  });
}
