import type { MetadataRoute } from "next";
import { getPublicEnvironment } from "@/config/env";
import { cachePublicData } from "@/server/cache/public-data";
import { getPrisma } from "@/server/database/prisma";
import { getPublishedBlogSitemapRecords } from "@/features/content/infrastructure/queries";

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
      getPrisma().courseLanguage.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true },
      }),
      getPublishedBlogSitemapRecords(),
    ]),
  "public-sitemap-records",
);
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { appUrl: base, publicBranchesEnabled } = getPublicEnvironment();
  const [courses, instructors, languages, blogPosts] =
    await getCachedSitemapRecords();
  const staticPaths = [
    "",
    "/about",
    "/courses",
    "/online-courses",
    "/in-person-courses",
    "/instructors",
    ...(publicBranchesEnabled ? ["/branches"] : []),
    "/placement-test",
    "/wheel",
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
    ...languages.map((item) => ({
      url: new URL(`/courses/language/${item.slug}`, base).href,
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
    ...blogPosts.map((item) => ({
      url: new URL(`/blog/${item.slug}`, base).href,
      lastModified: item.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
