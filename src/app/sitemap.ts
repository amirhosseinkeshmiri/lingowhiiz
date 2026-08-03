import type { MetadataRoute } from "next";
import { getEnvironment } from "@/config/env";
import { getPrisma } from "@/server/database/prisma";
export const revalidate = 300;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getEnvironment().appUrl;
  const [courses, instructors] = await Promise.all([
    getPrisma().course.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, updatedAt: true },
    }),
    getPrisma().instructor.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, updatedAt: true },
    }),
  ]);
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
