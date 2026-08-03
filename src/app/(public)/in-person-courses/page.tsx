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
  title: "دوره‌های حضوری",
  description: "دوره‌های حضوری منتشرشده لینگوویز.",
  alternates: {
    canonical: new URL("/in-person-courses", getEnvironment().appUrl),
  },
};
export default async function InPersonCoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = publicCourseFilterSchema.parse(
    parseSearchParams(await searchParams),
  );
  const filters = { ...parsed, mode: "IN_PERSON" as const };
  const result = await getPublicCourses(filters);
  return (
    <PublicCourseCatalog
      result={result}
      filters={filters}
      title="دوره‌های حضوری"
      description="فقط دوره‌های حضوری منتشرشده همراه با اطلاعات تأییدشده نمایش داده می‌شوند."
    />
  );
}
