import "server-only";

import { getPrisma } from "@/server/database/prisma";
import { getMediaStorage } from "@/features/media/infrastructure/storage";

export const COURSE_LANGUAGE_MEDIA_PAGE_SIZE = 12;

export async function getCourseLanguageMediaChoices(q: string, page: number) {
  const where = {
    status: "READY" as const,
    mimeType: { in: ["image/jpeg", "image/png", "image/webp"] },
    ...(q
      ? {
          OR: [
            { fileName: { contains: q, mode: "insensitive" as const } },
            { altText: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
  const [total, rows] = await Promise.all([
    getPrisma().mediaAsset.count({ where }),
    getPrisma().mediaAsset.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * COURSE_LANGUAGE_MEDIA_PAGE_SIZE,
      take: COURSE_LANGUAGE_MEDIA_PAGE_SIZE,
      select: {
        id: true,
        publicUrl: true,
        fileName: true,
        altText: true,
        storageKey: true,
      },
    }),
  ]);
  const storage = getMediaStorage();
  const items = storage.exists
    ? (
        await Promise.all(
          rows.map(async (row) =>
            (await storage.exists!(row.storageKey).catch(() => false))
              ? row
              : null,
          ),
        )
      ).filter((row): row is NonNullable<typeof row> => Boolean(row))
    : rows;
  return {
    items,
    page,
    pageCount: Math.max(1, Math.ceil(total / COURSE_LANGUAGE_MEDIA_PAGE_SIZE)),
  };
}
