import type { Metadata } from "next";
import { getPublicEnvironment } from "@/config/env";
import { parseSearchParams } from "@/features/catalog/domain/filters";
import { getPublishedInstructors } from "@/features/catalog/infrastructure/queries";
import { PublicInstructorCatalog } from "@/features/catalog/presentation/public-catalog";
import { cachePublicData } from "@/server/cache/public-data";
import "../catalog.css";
const getCachedPublishedInstructors = cachePublicData(
  getPublishedInstructors,
  "published-instructors",
);
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "مدرس‌های لینگوویز",
    description: "پروفایل مدرس‌های تأییدشده و منتشرشده لینگوویز.",
    alternates: {
      canonical: new URL("/instructors", getPublicEnvironment().appUrl),
    },
  };
}
export default async function InstructorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = parseSearchParams(await searchParams);
  const page = Math.max(1, Math.min(10000, Number(raw.page) || 1));
  const q = String(raw.q ?? "")
    .trim()
    .slice(0, 100);
  return (
    <PublicInstructorCatalog
      result={await getCachedPublishedInstructors(page, q)}
      q={q}
    />
  );
}
