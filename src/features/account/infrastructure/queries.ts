import "server-only";

import { getLearnerResult } from "@/features/placement/infrastructure/learner-queries";
import { getPrisma } from "@/server/database/prisma";
import { NotFoundError } from "@/server/errors/app-error";

export const LEARNER_CONTACT_PAGE_SIZE = 10;

export async function getLearnerAccount(userId: string) {
  const account = await getPrisma().user.findFirst({
    where: { id: userId, status: "ACTIVE" },
    select: {
      id: true,
      phoneNumber: true,
      createdAt: true,
      lastAuthenticatedAt: true,
      profile: {
        select: { firstName: true, lastName: true, displayName: true },
      },
    },
  });
  if (!account) throw new NotFoundError();
  return account;
}

export async function getLearnerPlacementSummary(userId: string) {
  const [latestAttempt, latestResult] = await Promise.all([
    getPrisma().placementAttempt.findFirst({
      where: { userId },
      orderBy: { startedAt: "desc" },
      select: {
        id: true,
        status: true,
        reviewStatus: true,
        startedAt: true,
        completedAt: true,
        expiresAt: true,
        calculatedLevelTitle: true,
        test: { select: { title: true } },
      },
    }),
    getPrisma().placementResult.findFirst({
      where: { attempt: { userId } },
      orderBy: { finalizedAt: "desc" },
      select: { attemptId: true },
    }),
  ]);
  const result = latestResult
    ? await getLearnerResult(latestResult.attemptId, userId)
    : null;
  return { latestAttempt, result };
}

export async function getRecentLearnerContacts(userId: string) {
  return getPrisma().contactSubmission.findMany({
    where: { userId },
    orderBy: { submittedAt: "desc" },
    take: 3,
    select: {
      id: true,
      subject: true,
      status: true,
      submittedAt: true,
      courseTitleSnapshot: true,
    },
  });
}

export async function getLearnerContacts(
  userId: string,
  requestedPage: number,
) {
  const where = { userId };
  const total = await getPrisma().contactSubmission.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / LEARNER_CONTACT_PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const items = await getPrisma().contactSubmission.findMany({
    where,
    orderBy: { submittedAt: "desc" },
    skip: (page - 1) * LEARNER_CONTACT_PAGE_SIZE,
    take: LEARNER_CONTACT_PAGE_SIZE,
    select: {
      id: true,
      subject: true,
      status: true,
      submittedAt: true,
      preferredContactMethod: true,
      courseTitleSnapshot: true,
    },
  });
  return { items, page, pageCount };
}

export async function getLearnerContactDetail(
  submissionId: string,
  userId: string,
) {
  const submission = await getPrisma().contactSubmission.findFirst({
    where: { id: submissionId, userId },
    select: {
      id: true,
      fullName: true,
      normalizedPhoneNumber: true,
      normalizedEmail: true,
      subject: true,
      message: true,
      preferredContactMethod: true,
      courseTitleSnapshot: true,
      status: true,
      submittedAt: true,
      resolvedAt: true,
    },
  });
  if (!submission) throw new NotFoundError();
  return submission;
}
