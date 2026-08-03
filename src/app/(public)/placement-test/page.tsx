import Link from "next/link";
import type { Metadata } from "next";

import { getEnvironment } from "@/config/env";
import { publicRoutes } from "@/config/public-site";
import { getPrisma } from "@/server/database/prisma";
import "../catalog.css";

export const revalidate = 300;
export const metadata: Metadata = {
  title: publicRoutes.placementTest.label,
  description: publicRoutes.placementTest.description,
  alternates: {
    canonical: new URL("/placement-test", getEnvironment().appUrl),
  },
};

export default async function Page() {
  const now = new Date();
  const tests = await getPrisma().placementTest.findMany({
    where: {
      status: "PUBLISHED",
      publishedVersionId: { not: null },
      AND: [
        { OR: [{ activeFrom: null }, { activeFrom: { lte: now } }] },
        { OR: [{ activeUntil: null }, { activeUntil: { gt: now } }] },
      ],
    },
    orderBy: { publishedAt: "desc" },
    take: 20,
    select: {
      id: true,
      title: true,
      shortDescription: true,
      timeLimitMinutes: true,
      requireAuthentication: true,
      publishedVersion: { select: { versionNumber: true } },
    },
  });
  return (
    <div className="catalog-public ui-container">
      <header className="catalog-public__header">
        <p className="home-eyebrow">ارزیابی مدیریت‌شده</p>
        <h1>{publicRoutes.placementTest.label}</h1>
        <p>{publicRoutes.placementTest.description}</p>
      </header>
      {tests.length ? (
        <div className="catalog-course-grid">
          {tests.map((test) => (
            <article className="catalog-course-card" key={test.id}>
              <div>
                <p className="catalog-card-meta">
                  نسخه {test.publishedVersion?.versionNumber}
                </p>
                <h2>{test.title}</h2>
                {test.shortDescription ? <p>{test.shortDescription}</p> : null}
                {test.timeLimitMinutes ? (
                  <p>{test.timeLimitMinutes} دقیقه</p>
                ) : null}
                <p>
                  {test.requireAuthentication
                    ? "برای شروع ورود امن لازم است."
                    : "سیاست شروع در Phase 10 فعال می‌شود."}
                </p>
                <span
                  className="ui-button ui-button--outline ui-button--medium"
                  aria-disabled="true"
                >
                  شروع آزمون در Phase 10
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-truthful-empty">
          <h2>هنوز آزمون منتشرشده‌ای در دسترس نیست</h2>
          <p>
            بانک سؤال و پاسخ‌های پیش‌نویس هرگز در این صفحه نمایش داده نمی‌شوند.
          </p>
          <Link
            className="ui-button ui-button--primary ui-button--medium"
            href="/contact"
          >
            درخواست راهنمایی
          </Link>
        </div>
      )}
    </div>
  );
}
