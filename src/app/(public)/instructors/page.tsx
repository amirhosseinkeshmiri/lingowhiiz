import type { Metadata } from "next";
import { createPublicMetadata } from "@/config/metadata";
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
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const raw = parseSearchParams(await searchParams);
  const page = Math.max(1, Math.min(10000, Number(raw.page) || 1));
  const keys = Object.keys(raw);
  const indexablePage =
    keys.length === 1 &&
    keys[0] === "page" &&
    raw.page === String(page) &&
    page > 1;
  const path = indexablePage
    ? (`/instructors?page=${page}` as const)
    : "/instructors";
  return createPublicMetadata({
    title: "مدرس‌های لینگوویز",
    description: "پروفایل مدرس‌های تأییدشده و منتشرشده لینگوویز.",
    path,
    ...(keys.length > 0 && !indexablePage
      ? { robots: { index: false, follow: true } }
      : {}),
  });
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
