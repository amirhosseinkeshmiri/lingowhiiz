import type { Metadata } from "next";
import { createPublicMetadata } from "@/config/metadata";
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
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const raw = parseSearchParams(await searchParams);
  const filters = publicCourseFilterSchema.parse(raw);
  const keys = Object.keys(raw);
  const indexablePage =
    keys.length === 1 &&
    keys[0] === "page" &&
    raw.page === String(filters.page) &&
    filters.page > 1;
  const path = indexablePage
    ? (`/online-courses?page=${filters.page}` as const)
    : "/online-courses";
  return createPublicMetadata({
    title: "دوره‌های آنلاین",
    description: "دوره‌های آنلاین منتشرشده لینگوویز.",
    path,
    ...(keys.length > 0 && !indexablePage
      ? { robots: { index: false, follow: true } }
      : {}),
  });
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
