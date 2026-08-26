import "server-only";

import type { Prisma } from "@prisma/client";

import { maskPhone } from "@/features/authorization/application/bootstrap-policy";
import { getPrisma } from "@/server/database/prisma";

import type {
  placementAttemptFilterSchema,
  placementTestFilterSchema,
} from "../domain/validation";
import type { z } from "zod";

type TestFilters = z.infer<typeof placementTestFilterSchema>;
type AttemptFilters = z.infer<typeof placementAttemptFilterSchema>;
const pageSize = 20;

export async function getPlacementTests(filters: TestFilters) {
  const where: Prisma.PlacementTestWhereInput = {
    ...(filters.q
      ? {
          OR: [
            { title: { contains: filters.q, mode: "insensitive" } },
            { slug: { contains: filters.q, mode: "insensitive" } },
            { key: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.language ? { language: filters.language } : {}),
  };
  const orderBy: Prisma.PlacementTestOrderByWithRelationInput =
    filters.sort === "oldest"
      ? { createdAt: "asc" }
      : filters.sort === "title"
        ? { title: "asc" }
        : { createdAt: "desc" };
  const prisma = getPrisma();
  const [items, count] = await Promise.all([
    prisma.placementTest.findMany({
      where,
      orderBy,
      skip: (filters.page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        language: true,
        publishedVersion: { select: { versionNumber: true } },
        _count: { select: { questions: true, versions: true, attempts: true } },
      },
    }),
    prisma.placementTest.count({ where }),
  ]);
  return {
    items,
    page: filters.page,
    pageCount: Math.max(1, Math.ceil(count / pageSize)),
  };
}

export function getPlacementTestEditor(testId: string) {
  return getPrisma().placementTest.findUnique({
    where: { id: testId },
    include: {
      questions: {
        where: { status: "ACTIVE" },
        select: { id: true },
      },
      levelRules: {
        orderBy: { sortOrder: "asc" },
        include: { recommendations: { orderBy: { sortOrder: "asc" } } },
      },
      versions: { orderBy: { versionNumber: "desc" } },
      _count: { select: { questions: true, attempts: true } },
    },
  });
}

export function getPlacementEditorOptions() {
  return Promise.all([
    getPrisma().placementSkillCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    getPrisma().course.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { title: "asc" },
      select: { id: true, title: true, slug: true },
      take: 200,
    }),
    getPrisma().mediaAsset.findMany({
      where: { status: { not: "ARCHIVED" } },
      orderBy: { createdAt: "desc" },
      select: { id: true, fileName: true, altText: true, status: true },
      take: 200,
    }),
  ]).then(([skills, courses, media]) => ({ skills, courses, media }));
}

export function getPlacementQuestions(testId: string) {
  return getPrisma().placementQuestion.findMany({
    where: { testId },
    orderBy: { sortOrder: "asc" },
    include: {
      skillCategory: { select: { title: true } },
      options: { orderBy: { sortOrder: "asc" } },
    },
  });
}

export function getPlacementQuestion(testId: string, id: string) {
  return getPrisma().placementQuestion.findFirst({
    where: { id, testId },
    include: { options: { orderBy: { sortOrder: "asc" } } },
  });
}

export async function getPlacementPreview(testId: string) {
  const test = await getPrisma().placementTest.findUnique({
    where: { id: testId },
    select: {
      id: true,
      title: true,
      instructions: true,
      timeLimitMinutes: true,
      showProgress: true,
      allowPreviousNavigation: true,
      questions: {
        where: { status: "ACTIVE" },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          prompt: true,
          supportingText: true,
          sortOrder: true,
          explanation: true,
          options: {
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              label: true,
              content: true,
              sortOrder: true,
              isCorrect: true,
            },
          },
        },
      },
    },
  });
  return test
    ? {
        ...test,
        instructions: test.instructions ?? "",
        versionId: `draft-${test.id}`,
      }
    : null;
}

export async function getPlacementAttempts(filters: AttemptFilters) {
  const queryIsUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      filters.q,
    );
  const dateFrom = /^\d{4}-\d{2}-\d{2}$/.test(filters.dateFrom)
    ? new Date(`${filters.dateFrom}T00:00:00.000Z`)
    : undefined;
  const dateTo = /^\d{4}-\d{2}-\d{2}$/.test(filters.dateTo)
    ? new Date(`${filters.dateTo}T23:59:59.999Z`)
    : undefined;
  const where: Prisma.PlacementAttemptWhereInput = {
    ...(filters.q
      ? {
          OR: [
            ...(queryIsUuid ? [{ id: { equals: filters.q } }] : []),
            { user: { phoneNumber: { contains: filters.q } } },
          ],
        }
      : {}),
    ...(filters.testId ? { testId: filters.testId } : {}),
    ...(filters.version
      ? { testVersion: { versionNumber: filters.version } }
      : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.reviewStatus ? { reviewStatus: filters.reviewStatus } : {}),
    ...(filters.level ? { calculatedLevelKey: filters.level } : {}),
    ...(dateFrom || dateTo
      ? {
          startedAt: {
            ...(dateFrom ? { gte: dateFrom } : {}),
            ...(dateTo ? { lte: dateTo } : {}),
          },
        }
      : {}),
  };
  const prisma = getPrisma();
  const orderBy: Prisma.PlacementAttemptOrderByWithRelationInput =
    filters.sort === "oldest"
      ? { startedAt: "asc" }
      : filters.sort === "score_high"
        ? { score: { sort: "desc", nulls: "last" } }
        : { startedAt: "desc" };
  const [items, count] = await Promise.all([
    prisma.placementAttempt.findMany({
      where,
      orderBy,
      skip: (filters.page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        status: true,
        reviewStatus: true,
        startedAt: true,
        completedAt: true,
        score: true,
        maximumScore: true,
        calculatedLevelTitle: true,
        user: { select: { phoneNumber: true } },
        test: { select: { title: true } },
        testVersion: { select: { versionNumber: true } },
      },
    }),
    prisma.placementAttempt.count({ where }),
  ]);
  return {
    items: items.map(({ user, ...item }) => ({
      ...item,
      maskedPhone: maskPhone(user.phoneNumber),
    })),
    page: filters.page,
    pageCount: Math.max(1, Math.ceil(count / pageSize)),
  };
}

export async function getPlacementAttemptDetail(
  attemptId: string,
  canReview: boolean,
) {
  const item = await getPrisma().placementAttempt.findUnique({
    where: { id: attemptId },
    include: {
      user: {
        select: {
          phoneNumber: true,
          profile: { select: { displayName: true } },
        },
      },
      test: { select: { title: true } },
      testVersion: { select: { versionNumber: true, maximumScore: true } },
      answers: {
        orderBy: { versionQuestion: { sortOrder: "asc" } },
        include: {
          versionQuestion: {
            select: {
              prompt: true,
              skillTitleSnapshot: true,
              difficulty: true,
              explanation: canReview,
            },
          },
        },
      },
      result: { include: { skillResults: { orderBy: { sortOrder: "asc" } } } },
      reviewNotes: {
        orderBy: { createdAt: "desc" },
        include: {
          authorUser: {
            select: { profile: { select: { displayName: true } } },
          },
        },
      },
    },
  });
  if (!item) return null;
  const relatedAttempts = await getPrisma().placementAttempt.findMany({
    where: { userId: item.userId, id: { not: item.id } },
    orderBy: { startedAt: "desc" },
    take: 10,
    select: {
      id: true,
      startedAt: true,
      status: true,
      score: true,
      maximumScore: true,
    },
  });
  return {
    ...item,
    user: {
      displayName: item.user.profile?.displayName ?? null,
      maskedPhone: maskPhone(item.user.phoneNumber),
    },
    answers: item.answers.map((answer) => ({
      ...answer,
      correctOptionSnapshot: canReview ? answer.correctOptionSnapshot : null,
      isCorrect: canReview ? answer.isCorrect : null,
    })),
    relatedAttempts,
  };
}

export function getPlacementAttemptFilterOptions() {
  return getPrisma().placementTest.findMany({
    orderBy: { title: "asc" },
    select: { id: true, title: true },
    take: 200,
  });
}
