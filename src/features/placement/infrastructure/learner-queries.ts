import "server-only";

import { z } from "zod";

import { getPrisma } from "@/server/database/prisma";
import { NotFoundError } from "@/server/errors/app-error";

const recommendationSchema = z.array(
  z.object({
    courseId: z.string().uuid(),
    title: z.string(),
    slug: z.string(),
  }),
);

export async function getPublishedPlacementIntroductions(now = new Date()) {
  return getPrisma().placementTest.findMany({
    where: {
      status: "PUBLISHED",
      publishedVersionId: { not: null },
      AND: [
        { OR: [{ activeFrom: null }, { activeFrom: { lte: now } }] },
        { OR: [{ activeUntil: null }, { activeUntil: { gt: now } }] },
      ],
    },
    orderBy: [{ publishedAt: "desc" }, { slug: "asc" }],
    take: 20,
    select: {
      slug: true,
      title: true,
      shortDescription: true,
      fullDescription: true,
      publishedVersion: {
        select: {
          instructions: true,
          maximumScore: true,
          timeLimitMinutes: true,
          attemptLimit: true,
          retakeCooldownHours: true,
          showProgress: true,
          allowPreviousNavigation: true,
          speakingReviewMode: true,
          writingReviewMode: true,
          _count: { select: { questions: true } },
        },
      },
    },
  });
}

export async function getLearnerResult(attemptId: string, userId: string) {
  const result = await getPrisma().placementResult.findFirst({
    where: { attempt: { id: attemptId, userId } },
    include: {
      attempt: {
        select: {
          id: true,
          status: true,
          reviewStatus: true,
          completedAt: true,
          test: { select: { title: true, slug: true } },
          testVersion: { select: { retakeCooldownHours: true } },
          approvalRequest: {
            select: {
              id: true,
              status: true,
              paymentOrder: { select: { status: true } },
              approvedCourse: {
                select: { title: true, slug: true, priceRial: true },
              },
              suggestedCourse: {
                select: { title: true, slug: true, priceRial: true },
              },
            },
          },
        },
      },
      skillResults: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!result) throw new NotFoundError();
  const snapshots = recommendationSchema.safeParse(
    result.recommendationsSnapshot,
  );
  const recommendations = snapshots.success ? snapshots.data : [];
  const published = recommendations.length
    ? await getPrisma().course.findMany({
        where: {
          id: { in: recommendations.map(({ courseId }) => courseId) },
          status: "PUBLISHED",
        },
        select: { id: true, slug: true },
      })
    : [];
  const publishedById = new Map(
    published.map((course) => [course.id, course.slug]),
  );
  return {
    attemptId: result.attempt.id,
    testTitle: result.attempt.test.title,
    testSlug: result.attempt.test.slug,
    status: result.attempt.status,
    reviewStatus: result.attempt.reviewStatus,
    completedAt: result.attempt.completedAt ?? result.finalizedAt,
    score: result.totalScore,
    maximumScore: result.maximumScore,
    correctCount: result.correctCount,
    totalQuestions: result.totalQuestions,
    levelKey: result.levelKey,
    levelTitle: result.levelTitle,
    description: result.description,
    recommendationText: result.recommendationText,
    approvalRequest: result.attempt.approvalRequest,
    skills: result.skillResults.map((skill) => ({
      key: skill.skillKey,
      title: skill.skillTitleSnapshot,
      earnedScore: skill.earnedScore,
      maximumScore: skill.maximumScore,
      answeredCount: skill.answeredCount,
      correctCount: skill.correctCount,
      incorrectCount: skill.incorrectCount,
      unansweredCount: skill.unansweredCount,
      percentage:
        skill.maximumScore > 0
          ? Math.round((skill.earnedScore / skill.maximumScore) * 100)
          : null,
    })),
    recommendations: recommendations.map((item) => ({
      title: item.title,
      href: publishedById.has(item.courseId)
        ? `/courses/${publishedById.get(item.courseId)}`
        : null,
    })),
  };
}

export async function getLearnerPlacementHistory(userId: string, page: number) {
  const take = 10;
  const where = { userId };
  const count = await getPrisma().placementAttempt.count({ where });
  const pageCount = Math.max(1, Math.ceil(count / take));
  const safePage = Math.min(page, pageCount);
  const items = await getPrisma().placementAttempt.findMany({
    where,
    orderBy: { startedAt: "desc" },
    skip: (safePage - 1) * take,
    take,
    select: {
      id: true,
      status: true,
      reviewStatus: true,
      startedAt: true,
      completedAt: true,
      expiresAt: true,
      score: true,
      maximumScore: true,
      calculatedLevelTitle: true,
      test: { select: { title: true, slug: true } },
    },
  });
  return { items, page: safePage, pageCount };
}
