import "server-only";

import type { Prisma } from "@prisma/client";
import { getUserDisplayName } from "@/features/account/domain/identity";

import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { normalizeIranianMobile } from "@/features/auth/domain/phone";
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
        _count: { select: { questions: true, attempts: true } },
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
        orderBy: { sortOrder: "asc" },
        include: { options: { orderBy: { sortOrder: "asc" } } },
      },
      courses: {
        orderBy: { sortOrder: "asc" },
        include: {
          course: {
            select: { id: true, title: true, slug: true, status: true },
          },
        },
      },
      _count: { select: { questions: true, attempts: true } },
    },
  });
}

export function getPlacementEditorOptions() {
  return getPrisma()
    .course.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { title: "asc" },
      select: { id: true, title: true, slug: true },
      take: 200,
    })
    .then((courses) => ({ courses }));
}

export async function getPlacementAttempts(filters: AttemptFilters) {
  const normalizedPhone = normalizeIranianMobile(filters.q);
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
            ...(normalizedPhone
              ? [{ user: { phoneNumber: normalizedPhone } }]
              : []),
            {
              user: {
                profile: {
                  firstName: { contains: filters.q, mode: "insensitive" },
                },
              },
            },
            {
              user: {
                profile: {
                  lastName: { contains: filters.q, mode: "insensitive" },
                },
              },
            },
            {
              result: {
                suggestedCourse: {
                  title: { contains: filters.q, mode: "insensitive" },
                },
              },
            },
            {
              approvalRequest: {
                approvedCourse: {
                  title: { contains: filters.q, mode: "insensitive" },
                },
              },
            },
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
        user: {
          select: {
            phoneNumber: true,
            profile: {
              select: { firstName: true, lastName: true, displayName: true },
            },
          },
        },
        test: { select: { title: true } },
        testVersion: { select: { versionNumber: true } },
        result: { select: { suggestedCourse: { select: { title: true } } } },
        approvalRequest: {
          select: {
            id: true,
            status: true,
            approvedCourse: { select: { title: true } },
            paymentOrder: { select: { status: true } },
          },
        },
      },
    }),
    prisma.placementAttempt.count({ where }),
  ]);
  return {
    items: items.map(({ user, ...item }) => ({
      ...item,
      learnerName: getUserDisplayName(user.profile, "ثبت نشده"),
      phoneNumber: user.phoneNumber,
      displayPhone: formatPhoneForAuthorizedAdmin(user.phoneNumber),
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
          profile: {
            select: { firstName: true, lastName: true, displayName: true },
          },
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
            select: {
              profile: {
                select: { firstName: true, lastName: true, displayName: true },
              },
            },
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
      displayName: getUserDisplayName(item.user.profile, "") || null,
      phoneNumber: item.user.phoneNumber,
      displayPhone: formatPhoneForAuthorizedAdmin(item.user.phoneNumber),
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
