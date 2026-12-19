import "server-only";

import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { getPublicEnvironment } from "@/config/env";
import { getPrisma } from "@/server/database/prisma";
import { campaignStatuses, scheduleStates } from "./domain";

export const campaignFilters = z.object({
  q: z.string().trim().max(120).catch(""),
  status: z.enum(["", ...campaignStatuses]).catch(""),
  schedule: z.enum(["", ...scheduleStates]).catch(""),
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
});

export function campaignUrl(slug: string) {
  return new URL(`/campaigns/${slug}`, getPublicEnvironment().appUrl).href;
}

export async function listCampaigns(
  filters: z.infer<typeof campaignFilters>,
  now: Date,
) {
  const db = getPrisma();
  const where: Prisma.CampaignWhereInput = {
    ...(filters.q
      ? {
          OR: [
            { internalName: { contains: filters.q, mode: "insensitive" } },
            { slug: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(filters.status ? { publicationStatus: filters.status } : {}),
    ...(filters.schedule === "upcoming"
      ? { startsAt: { gt: now }, endsAt: { not: null } }
      : {}),
    ...(filters.schedule === "active"
      ? { startsAt: { lte: now }, endsAt: { gt: now } }
      : {}),
    ...(filters.schedule === "ended"
      ? { startsAt: { not: null }, endsAt: { lte: now } }
      : {}),
  };
  const size = 25;
  const pageCount = Math.max(
    1,
    Math.ceil((await db.campaign.count({ where })) / size),
  );
  const page = Math.min(filters.page, pageCount);
  const rows = await db.campaign.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    take: size,
    skip: (page - 1) * size,
    select: {
      id: true,
      internalName: true,
      slug: true,
      publicationStatus: true,
      startsAt: true,
      endsAt: true,
      updatedAt: true,
      _count: { select: { submissions: true } },
    },
  });
  const counts = rows.length
    ? await db.campaignSubmission.groupBy({
        by: ["campaignId"],
        where: { campaignId: { in: rows.map(({ id }) => id) }, status: "NEW" },
        _count: { _all: true },
      })
    : [];
  const newByCampaign = new Map(
    counts.map((row) => [row.campaignId, row._count._all]),
  );
  return {
    page,
    pageCount,
    items: rows.map((row) => ({
      ...row,
      newCount: newByCampaign.get(row.id) ?? 0,
    })),
  };
}

export function getCampaign(id: string) {
  const media = {
    select: { id: true, fileName: true, storageKey: true },
  } as const;
  return getPrisma().campaign.findUnique({
    where: { id },
    include: { desktopHeroMedia: media, mobileHeroMedia: media },
  });
}
