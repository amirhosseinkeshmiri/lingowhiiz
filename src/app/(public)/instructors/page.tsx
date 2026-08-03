import type { Metadata } from "next";
import { getEnvironment } from "@/config/env";
import { parseSearchParams } from "@/features/catalog/domain/filters";
import { getPublishedInstructors } from "@/features/catalog/infrastructure/queries";
import { PublicInstructorCatalog } from "@/features/catalog/presentation/public-catalog";
import "../catalog.css";
export const revalidate = 300;
export const metadata: Metadata = {
  title: "مدرس‌های لینگوویز",
  description: "پروفایل مدرس‌های تأییدشده و منتشرشده لینگوویز.",
  alternates: { canonical: new URL("/instructors", getEnvironment().appUrl) },
};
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
      result={await getPublishedInstructors(page, q)}
      q={q}
    />
  );
}
