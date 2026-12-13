import "server-only";
import type { Prisma } from "@prisma/client";
import { normalizeIranianMobile } from "@/features/auth/domain/phone";
import { getPrisma } from "@/server/database/prisma";
import { crmFilters, interactionRange } from "./domain";

export const contactScope = {
  roles: {
    some: { role: { key: "student" } },
    every: { role: { key: "student", permissions: { none: {} } } },
  },
  OR: [{ status: "ACTIVE" }, { crmInteractions: { some: {} } }],
} satisfies Prisma.UserWhereInput;

export function contactWhere(
  filters: ReturnType<typeof crmFilters>,
  now = new Date(),
): Prisma.UserWhereInput {
  const { q, history, follow, from, to } = filters;
  const phone = normalizeIranianMobile(q);
  const and: Prisma.UserWhereInput[] = [contactScope];
  if (q)
    and.push({
      OR: [
        ...(phone ? [{ phoneNumber: phone }] : []),
        {
          profile: { is: { firstName: { contains: q, mode: "insensitive" } } },
        },
        { profile: { is: { lastName: { contains: q, mode: "insensitive" } } } },
        {
          profile: {
            is: { displayName: { contains: q, mode: "insensitive" } },
          },
        },
      ],
    });
  if (history === "yes") and.push({ crmInteractions: { some: {} } });
  if (history === "no") and.push({ crmInteractions: { none: {} } });
  if (from || to)
    and.push({
      crmInteractions: { some: { occurredAt: interactionRange(filters) } },
    });
  const scheduled = { followUpAt: { not: null } };
  if (follow === "yes") and.push({ crmInteractions: { some: scheduled } });
  if (follow === "no") and.push({ crmInteractions: { none: scheduled } });
  if (follow === "due")
    and.push({
      crmInteractions: {
        some: { followUpAt: { lte: now } },
        none: { followUpAt: { gt: now } },
      },
    });
  return { AND: and };
}

const profile = {
  select: { firstName: true, lastName: true, displayName: true },
} as const;
export const identitySelect = { profile, phoneNumber: true } as const;
export const timelineOrder = [
  { occurredAt: "desc" },
  { id: "desc" },
] satisfies Prisma.CrmInteractionOrderByWithRelationInput[];
export const interactionSelect = {
  id: true,
  occurredAt: true,
  createdAt: true,
  type: true,
  subject: true,
  description: true,
  followUpAt: true,
  createdBy: { select: { profile } },
} satisfies Prisma.CrmInteractionSelect;

export const contactSelect = {
  ...identitySelect,
  id: true,
  status: true,
  createdAt: true,
  _count: { select: { crmInteractions: true } },
  crmInteractions: {
    take: 1,
    orderBy: timelineOrder,
    select: { occurredAt: true },
  },
} satisfies Prisma.UserSelect;
export type Contact = Prisma.UserGetPayload<{
  select: typeof contactSelect;
}> & { followUpAt: Date | null };

export async function withFollowUps(
  rows: Prisma.UserGetPayload<{ select: typeof contactSelect }>[],
): Promise<Contact[]> {
  if (!rows.length) return [];
  const pending = await getPrisma().crmInteraction.groupBy({
    by: ["userId"],
    where: {
      userId: { in: rows.map(({ id }) => id) },
      followUpAt: { not: null },
    },
    _max: { followUpAt: true },
  });
  const dates = new Map(
    pending.map(({ userId, _max }) => [userId, _max.followUpAt]),
  );
  return rows.map((row) => ({ ...row, followUpAt: dates.get(row.id) ?? null }));
}

export const pageSize = 25;

export async function contactPage(
  where: Prisma.UserWhereInput,
  requestedPage: number,
) {
  const db = getPrisma();
  const total = await db.user.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, pageCount);
  const rows = await db.user.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: pageSize,
    skip: (page - 1) * pageSize,
    select: contactSelect,
  });
  return { items: await withFollowUps(rows), page, pageCount };
}

export async function* exportContacts(where: Prisma.UserWhereInput) {
  let after: string | undefined;
  for (;;) {
    const rows = await getPrisma().user.findMany({
      where: { AND: [where, after ? { id: { gt: after } } : {}] },
      orderBy: { id: "asc" },
      take: 500,
      select: contactSelect,
    });
    yield* await withFollowUps(rows);
    if (rows.length < 500) return;
    after = rows.at(-1)?.id;
  }
}

export async function* exportInteractions(
  where: Prisma.UserWhereInput,
  filters: ReturnType<typeof crmFilters>,
) {
  let after: string | undefined;
  for (;;) {
    const rows = await getPrisma().crmInteraction.findMany({
      where: {
        user: { is: where },
        occurredAt: interactionRange(filters),
        ...(after ? { id: { gt: after } } : {}),
      },
      orderBy: { id: "asc" },
      take: 500,
      select: { ...interactionSelect, user: { select: identitySelect } },
    });
    yield* rows;
    if (rows.length < 500) return;
    after = rows.at(-1)?.id;
  }
}
