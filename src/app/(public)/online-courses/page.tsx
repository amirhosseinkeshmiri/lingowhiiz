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
  "public-online-courses",
);
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "دوره‌های آنلاین",
    description: "دوره‌های آنلاین منتشرشده لینگوویز.",
    alternates: {
      canonical: new URL("/online-courses", getPublicEnvironment().appUrl),
    },
  };
}
export default async function OnlineCoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = publicCourseFilterSchema.parse(
    parseSearchParams(await searchParams),
  );
  const filters = { ...parsed, mode: "ONLINE" as const };
  const result = await getCachedPublicCourses(filters);
  return (
    <PublicCourseCatalog
      result={result}
      filters={filters}
      title="دوره‌های آنلاین"
      description="گزینه‌های آنلاین تأییدشده برای یادگیری منعطف از موقعیت‌های مختلف."
    />
  );
}
