import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/public";
import { createPublicMetadata } from "@/config/metadata";
import {
  parseSearchParams,
  publicCourseFilterSchema,
} from "@/features/catalog/domain/filters";
import {
  getPublicCourseLanguage,
  listPublishedCoursesByLanguage,
} from "@/features/catalog/infrastructure/queries";
import { PublicCourseCatalog } from "@/features/catalog/presentation/public-catalog";
import { cachePublicData } from "@/server/cache/public-data";

import "../../../catalog.css";

const getCachedPublicLanguage = cachePublicData(
  getPublicCourseLanguage,
  "public-course-language",
);
const getCachedLanguageCourses = cachePublicData(
  listPublishedCoursesByLanguage,
  "public-language-courses",
);

export const dynamic = "force-dynamic";

type LanguagePageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
  searchParams,
}: LanguagePageProps): Promise<Metadata> {
  const { slug } = await params;
  const language = await getCachedPublicLanguage(slug);
  if (!language)
    return {
      title: "زبان پیدا نشد",
      robots: { index: false, follow: false },
    };
  const raw = parseSearchParams(await searchParams);
  const filters = publicCourseFilterSchema.parse(raw);
  const keys = Object.keys(raw);
  const indexablePage =
    keys.length === 1 &&
    keys[0] === "page" &&
    raw.page === String(filters.page) &&
    filters.page > 1;
  const basePath: `/${string}` = `/courses/language/${language.slug}`;
  const path = indexablePage
    ? (`${basePath}?page=${filters.page}` as `/${string}`)
    : basePath;
  return createPublicMetadata({
    title: `دوره‌های زبان ${language.title}`,
    description: `دوره‌های منتشرشده زبان ${language.title} در لینگوویز با امکان انتخاب دسته‌بندی.`,
    path,
    ...(keys.length > 0 && !indexablePage
      ? { robots: { index: false, follow: true } }
      : {}),
  });
}

export default async function LanguageCoursesPage({
  params,
  searchParams,
}: LanguagePageProps) {
  const { slug } = await params;
  const language = await getCachedPublicLanguage(slug);
  if (!language) notFound();
  const filters = publicCourseFilterSchema.parse(
    parseSearchParams(await searchParams),
  );
  const result = await getCachedLanguageCourses(language.id, filters);

  return (
    <>
      <div className="ui-container">
        <Breadcrumbs
          items={[
            { label: "خانه", href: "/" },
            { label: "دوره‌ها", href: "/courses" },
            {
              label: language.title,
              href: `/courses/language/${language.slug}`,
            },
          ]}
        />
      </div>
      <PublicCourseCatalog
        description={`فقط دوره‌های منتشرشده زبان ${language.title} نمایش داده می‌شوند؛ می‌توانید دسته یا شیوه برگزاری را محدود کنید.`}
        filters={filters}
        result={result}
        title={`دوره‌های زبان ${language.title}`}
      />
    </>
  );
}
