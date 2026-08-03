import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/public";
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
  title: "دوره‌های زبان",
  description:
    "فهرست دوره‌های منتشرشده لینگوویز با فیلتر واقعی دسته و شیوه برگزاری.",
  alternates: { canonical: new URL("/courses", getEnvironment().appUrl) },
};
export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = publicCourseFilterSchema.parse(
    parseSearchParams(await searchParams),
  );
  const result = await getPublicCourses(filters);
  return (
    <>
      <div className="ui-container">
        <Breadcrumbs
          items={[{ label: "خانه", href: "/" }, { label: "دوره‌ها" }]}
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
