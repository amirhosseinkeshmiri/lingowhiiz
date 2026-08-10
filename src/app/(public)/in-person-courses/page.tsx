import type { Metadata } from "next";
import { getPublicEnvironment } from "@/config/env";
import {
  publicCourseFilterSchema,
  parseSearchParams,
} from "@/features/catalog/domain/filters";
import { getPublicCourses } from "@/features/catalog/infrastructure/queries";
import { PublicCourseCatalog } from "@/features/catalog/presentation/public-catalog";
import { cachePublicData } from "@/server/cache/public-data";
import "../catalog.css";
const getCachedPublicCourses = cachePublicData(
  getPublicCourses,
  "public-in-person-courses",
);
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "دوره‌های حضوری",
    description: "دوره‌های حضوری منتشرشده لینگوویز.",
    alternates: {
      canonical: new URL("/in-person-courses", getPublicEnvironment().appUrl),
    },
  };
}
export default async function InPersonCoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = publicCourseFilterSchema.parse(
    parseSearchParams(await searchParams),
  );
  const filters = { ...parsed, mode: "IN_PERSON" as const };
  const result = await getCachedPublicCourses(filters);
  return (
    <PublicCourseCatalog
      result={result}
      filters={filters}
      title="دوره‌های حضوری"
      description="فقط دوره‌های حضوری منتشرشده همراه با اطلاعات تأییدشده نمایش داده می‌شوند."
    />
  );
}
