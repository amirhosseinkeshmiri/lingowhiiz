import "server-only";

import type { Prisma } from "@prisma/client";

import { getPrisma } from "@/server/database/prisma";

import {
  financeDateBounds,
  type FinanceFilters,
} from "../domain/finance-filters";

export const FINANCE_PAGE_SIZE = 25;
export const FINANCE_EXPORT_BATCH_SIZE = 500;

const transactionSelect = {
  id: true,
  status: true,
  originalAmountRial: true,
  discountAmountRial: true,
  payableAmountRial: true,
  discountCodeSnapshot: true,
  paymentSource: true,
  paidAt: true,
  user: {
    select: {
      phoneNumber: true,
      profile: {
        select: { firstName: true, lastName: true, displayName: true },
      },
    },
  },
  course: {
    select: {
      title: true,
      courseLanguage: { select: { title: true } },
      category: { select: { title: true } },
    },
  },
  attempts: {
    where: { status: "VERIFIED" as const },
    orderBy: { verifiedAt: "desc" as const },
    take: 1,
    select: { refNum: true, resNum: true, verifiedAt: true },
  },
} satisfies Prisma.PaymentOrderSelect;

export type FinanceTransaction = Prisma.PaymentOrderGetPayload<{
  select: typeof transactionSelect;
}>;

function phoneCandidates(query: string) {
  const compact = query.replace(/[\s()-]/gu, "");
  const values = new Set([compact]);
  if (/^09\d{9}$/u.test(compact)) values.add(`+98${compact.slice(1)}`);
  if (/^\+98\d{10}$/u.test(compact)) values.add(`0${compact.slice(3)}`);
  return [...values].filter(Boolean);
}

export function financeOrderWhere(
  filters: FinanceFilters,
): Prisma.PaymentOrderWhereInput {
  const { from, toExclusive } = financeDateBounds(filters);
  const query = filters.q.trim();
  const phones = phoneCandidates(query);
  return {
    status: "PAID",
    paidAt: { gte: from, lt: toExclusive },
    ...(filters.type === "CASH"
      ? { paymentSource: "SEP" }
      : filters.type === "FREE"
        ? { paymentSource: "FREE_DISCOUNT" }
        : {}),
    ...(filters.course ? { courseId: filters.course } : {}),
    ...(filters.language || filters.category
      ? {
          course: {
            ...(filters.language ? { languageId: filters.language } : {}),
            ...(filters.category ? { categoryId: filters.category } : {}),
          },
        }
      : {}),
    ...(query
      ? {
          OR: [
            {
              user: {
                profile: {
                  is: { firstName: { contains: query, mode: "insensitive" } },
                },
              },
            },
            {
              user: {
                profile: {
                  is: { lastName: { contains: query, mode: "insensitive" } },
                },
              },
            },
            {
              user: {
                profile: {
                  is: { displayName: { contains: query, mode: "insensitive" } },
                },
              },
            },
            ...phones.map((phoneNumber) => ({
              user: { phoneNumber: { contains: phoneNumber } },
            })),
            { course: { title: { contains: query, mode: "insensitive" } } },
            {
              attempts: {
                some: { refNum: { contains: query, mode: "insensitive" } },
              },
            },
            {
              attempts: {
                some: { resNum: { contains: query, mode: "insensitive" } },
              },
            },
          ],
        }
      : {}),
  };
}

export async function getFinanceReport(filters: FinanceFilters) {
  const prisma = getPrisma();
  const where = financeOrderWhere(filters);
  const cashWhere: Prisma.PaymentOrderWhereInput = {
    AND: [where, { paymentSource: "SEP" }],
  };
  const freeWhere: Prisma.PaymentOrderWhereInput = {
    AND: [where, { paymentSource: "FREE_DISCOUNT" }],
  };
  const [items, total, totals, cashCount, freeCount] = await Promise.all([
    prisma.paymentOrder.findMany({
      where,
      select: transactionSelect,
      orderBy: [{ paidAt: "desc" }, { id: "desc" }],
      skip: (filters.page - 1) * FINANCE_PAGE_SIZE,
      take: FINANCE_PAGE_SIZE,
    }),
    prisma.paymentOrder.count({ where }),
    prisma.paymentOrder.aggregate({
      where,
      _sum: {
        originalAmountRial: true,
        discountAmountRial: true,
        payableAmountRial: true,
      },
    }),
    prisma.paymentOrder.count({ where: cashWhere }),
    prisma.paymentOrder.count({ where: freeWhere }),
  ]);
  return {
    items,
    total,
    page: Math.min(
      filters.page,
      Math.max(1, Math.ceil(total / FINANCE_PAGE_SIZE)),
    ),
    pageCount: Math.max(1, Math.ceil(total / FINANCE_PAGE_SIZE)),
    summary: {
      gross: totals._sum.originalAmountRial ?? 0n,
      discount: totals._sum.discountAmountRial ?? 0n,
      net: totals._sum.payableAmountRial ?? 0n,
      cashCount,
      freeCount,
    },
  };
}

export async function getFinanceFilterOptions() {
  const prisma = getPrisma();
  const [courses, languages, categories] = await Promise.all([
    prisma.course.findMany({
      where: { paymentOrders: { some: { status: "PAID" } } },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
    prisma.courseLanguage.findMany({
      where: {
        courses: { some: { paymentOrders: { some: { status: "PAID" } } } },
      },
      select: { id: true, title: true },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    }),
    prisma.courseCategory.findMany({
      where: {
        courses: { some: { paymentOrders: { some: { status: "PAID" } } } },
      },
      select: { id: true, title: true },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    }),
  ]);
  return { courses, languages, categories };
}

export async function getFinanceOrderDetail(orderId: string) {
  return getPrisma().paymentOrder.findFirst({
    where: { id: orderId, status: "PAID" },
    select: {
      ...transactionSelect,
      attempts: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          provider: true,
          status: true,
          resNum: true,
          refNum: true,
          gatewayState: true,
          failureCategory: true,
          createdAt: true,
          verifiedAt: true,
          failedAt: true,
        },
      },
    },
  });
}

export async function* iterateFinanceTransactions(filters: FinanceFilters) {
  const where = financeOrderWhere(filters);
  let cursor: string | undefined;
  while (true) {
    const rows = await getPrisma().paymentOrder.findMany({
      where,
      select: transactionSelect,
      orderBy: { id: "asc" },
      take: FINANCE_EXPORT_BATCH_SIZE,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    for (const row of rows) yield row;
    if (rows.length < FINANCE_EXPORT_BATCH_SIZE) return;
    cursor = rows.at(-1)?.id;
  }
}
