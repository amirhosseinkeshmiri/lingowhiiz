import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/public";
import { createPublicMetadata } from "@/config/metadata";
import { listPublicCourseLanguages } from "@/features/catalog/infrastructure/queries";
import { PublicLanguageCatalog } from "@/features/catalog/presentation/public-catalog";
import { cachePublicData } from "@/server/cache/public-data";

import "../catalog.css";

const getCachedPublicLanguages = cachePublicData(
  listPublicCourseLanguages,
  "public-course-languages",
);
export const dynamic = "force-dynamic";
export function generateMetadata(): Metadata {
  return createPublicMetadata({
    title: "دوره‌های زبان",
    description:
      "انتخاب زبان و مشاهده دوره‌های منتشرشده لینگوویز بر اساس زبان و دسته‌بندی.",
    path: "/courses",
  });
}

export default async function CoursesPage() {
  const languages = await getCachedPublicLanguages();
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
      <PublicLanguageCatalog languages={languages} />
    </>
  );
}
