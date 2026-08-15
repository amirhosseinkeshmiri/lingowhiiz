import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/public";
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
  "public-courses",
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
    ? (`/courses?page=${filters.page}` as const)
    : "/courses";
  return createPublicMetadata({
    title: "دوره‌های زبان",
    description:
      "فهرست دوره‌های منتشرشده لینگوویز با فیلتر واقعی دسته و شیوه برگزاری.",
    path,
    ...(keys.length > 0 && !indexablePage
      ? { robots: { index: false, follow: true } }
      : {}),
  });
}
export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = publicCourseFilterSchema.parse(
    parseSearchParams(await searchParams),
  );
  const result = await getCachedPublicCourses(filters);
  return (
    <>
      <div className="ui-container">
        <Breadcrumbs
          items={[
            { label: "خانه", href: "/" },
            { label: "دوره‌ها", href: "/courses" },
          ]}
        />
      </div>
      <PublicCourseCatalog
        result={result}
        filters={filters}
        title="دوره‌های زبان لینگوویز"
        description="فقط دوره‌هایی که اطلاعاتشان تکمیل و منتشر شده است در این فهرست دیده می‌شوند."
      />
    </>
  );
}
