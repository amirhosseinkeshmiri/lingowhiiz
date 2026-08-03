import type { Metadata } from "next";
import { getEnvironment } from "@/config/env";
import {
  publicCourseFilterSchema,
  parseSearchParams,
} from "@/features/catalog/domain/filters";
import { getPublicCourses } from "@/features/catalog/infrastructure/queries";
import { PublicCourseCatalog } from "@/features/catalog/presentation/public-catalog";
import "../catalog.css";
export const revalidate = 300;
export const metadata: Metadata = {
  title: "دوره‌های آنلاین",
  description: "دوره‌های آنلاین منتشرشده لینگوویز.",
  alternates: {
    canonical: new URL("/online-courses", getEnvironment().appUrl),
  },
};
export default async function OnlineCoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = publicCourseFilterSchema.parse(
    parseSearchParams(await searchParams),
  );
  const filters = { ...parsed, mode: "ONLINE" as const };
  const result = await getPublicCourses(filters);
  return (
    <PublicCourseCatalog
      result={result}
      filters={filters}
      title="دوره‌های آنلاین"
      description="گزینه‌های آنلاین تأییدشده برای یادگیری منعطف از موقعیت‌های مختلف."
    />
  );
}
