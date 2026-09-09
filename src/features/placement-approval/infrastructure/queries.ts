import "server-only";

import type { PlacementApprovalStatus } from "@prisma/client";
import { getPrisma } from "@/server/database/prisma";

const pageSize = 20;

export async function getPlacementApprovalRequests(input: {
  page: number;
  status: "ALL" | PlacementApprovalStatus;
}) {
  const where = input.status === "ALL" ? {} : { status: input.status };
  const [items, count] = await Promise.all([
    getPrisma().placementApprovalRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (input.page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        score: true,
        status: true,
        createdAt: true,
        approvedAt: true,
        paymentOrder: { select: { status: true } },
        user: {
          select: {
            phoneNumber: true,
            profile: {
              select: { firstName: true, lastName: true, displayName: true },
            },
          },
        },
        suggestedCourse: { select: { title: true } },
        approvedCourse: { select: { title: true } },
      },
    }),
    getPrisma().placementApprovalRequest.count({ where }),
  ]);
  return {
    items,
    page: input.page,
    pageCount: Math.max(1, Math.ceil(count / pageSize)),
  };
}

export function getPlacementApprovalRequest(id: string) {
  return getPrisma().placementApprovalRequest.findUnique({
    where: { id },
    select: {
      id: true,
      score: true,
      status: true,
      createdAt: true,
      approvedAt: true,
      paymentOrder: {
        include: {
          attempts: {
            where: { status: "VERIFIED" },
            orderBy: { verifiedAt: "desc" },
            take: 1,
          },
        },
      },
      user: {
        select: {
          phoneNumber: true,
          profile: {
            select: { firstName: true, lastName: true, displayName: true },
          },
        },
      },
      suggestedCourse: {
        select: {
          id: true,
          title: true,
          slug: true,
          priceRial: true,
          languageId: true,
        },
      },
      approvedCourse: {
        select: { id: true, title: true, slug: true, priceRial: true },
      },
      placementAttempt: {
        select: { id: true, test: { select: { title: true } } },
      },
      approvedByUser: {
        select: {
          phoneNumber: true,
          profile: {
            select: { firstName: true, lastName: true, displayName: true },
          },
        },
      },
    },
  });
}

export async function getApprovalCourseOptions(
  suggestedLanguageId: string | null,
  approvedCourseId?: string | null,
) {
  const courses = await getPrisma().course.findMany({
    where: {
      OR: [
        { status: "PUBLISHED", priceRial: { gt: 0 } },
        ...(approvedCourseId ? [{ id: approvedCourseId }] : []),
      ],
    },
    orderBy: { title: "asc" },
    take: 200,
    select: {
      id: true,
      title: true,
      priceRial: true,
      languageId: true,
      courseLanguage: { select: { title: true } },
      category: { select: { title: true } },
    },
  });
  return courses.sort(
    (a, b) =>
      Number(b.languageId === suggestedLanguageId) -
      Number(a.languageId === suggestedLanguageId),
  );
}

export function getPaymentEligibility(requestId: string, userId: string) {
  return getPrisma().placementApprovalRequest.findFirst({
    where: { id: requestId, userId, status: "APPROVED" },
    select: {
      id: true,
      approvedAt: true,
      suggestedCourse: { select: { title: true, slug: true, priceRial: true } },
    },
  });
}
