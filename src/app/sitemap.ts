import type { MetadataRoute } from "next";
import { getPublicEnvironment } from "@/config/env";
import { cachePublicData } from "@/server/cache/public-data";
import { getPrisma } from "@/server/database/prisma";

const getCachedSitemapRecords = cachePublicData(
  async () =>
    Promise.all([
      getPrisma().course.findMany({
        where: { status: "PUBLISHED" },
        select: { slug: true, updatedAt: true },
      }),
      getPrisma().instructor.findMany({
        where: { status: "PUBLISHED" },
        select: { slug: true, updatedAt: true },
      }),
    ]),
  "public-sitemap-records",
);
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getPublicEnvironment().appUrl;
  const [courses, instructors] = await getCachedSitemapRecords();
  const staticPaths = [
    "",
    "/about",
    "/courses",
    "/online-courses",
    "/in-person-courses",
    "/instructors",
    "/branches",
    "/contact",
    "/faq",
    "/blog",
  ];
  return [
    ...staticPaths.map((path) => ({
      url: new URL(path || "/", base).href,
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.7,
    })),
    ...courses.map((item) => ({
      url: new URL(`/courses/${item.slug}`, base).href,
      lastModified: item.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...instructors.map((item) => ({
      url: new URL(`/instructors/${item.slug}`, base).href,
      lastModified: item.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
