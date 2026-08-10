import Link from "next/link";
import type { Metadata } from "next";

import { getPublicEnvironment } from "@/config/env";
import { publicRoutes } from "@/config/public-site";
import { getPublishedPlacementIntroductions } from "@/features/placement/infrastructure/learner-queries";
import { cachePublicData } from "@/server/cache/public-data";
import "../catalog.css";

const getCachedPublishedPlacementIntroductions = cachePublicData(
  () => getPublishedPlacementIntroductions(),
  "published-placement-introductions",
);
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: publicRoutes.placementTest.label,
    description: publicRoutes.placementTest.description,
    alternates: {
      canonical: new URL("/placement-test", getPublicEnvironment().appUrl),
    },
  };
}

export default async function Page() {
  const tests = await getCachedPublishedPlacementIntroductions();
  return (
    <div className="catalog-public ui-container">
      <header className="catalog-public__header">
        <p className="home-eyebrow">ارزیابی مدیریت‌شده</p>
        <h1>{publicRoutes.placementTest.label}</h1>
        <p>{publicRoutes.placementTest.description}</p>
      </header>
      {tests.length ? (
        <div className="catalog-course-grid">
          {tests.map((test) => {
            const version = test.publishedVersion!;
            return (
              <article className="catalog-course-card" key={test.slug}>
                <h2>{test.title}</h2>
                {test.shortDescription ? <p>{test.shortDescription}</p> : null}
                <p>{version.instructions}</p>
                <dl className="placement-intro-facts">
                  <div>
                    <dt>تعداد سؤال</dt>
                    <dd>حدود {version._count.questions}</dd>
                  </div>
                  <div>
                    <dt>زمان</dt>
                    <dd>
                      {version.timeLimitMinutes
                        ? `${version.timeLimitMinutes} دقیقه`
                        : "بدون محدودیت زمانی"}
                    </dd>
                  </div>
                  <div>
                    <dt>تعداد تلاش</dt>
                    <dd>{version.attemptLimit ?? "بدون سقف تنظیم‌شده"}</dd>
                  </div>
                  <div>
                    <dt>تلاش دوباره</dt>
                    <dd>
                      {version.retakeCooldownHours
                        ? `پس از ${version.retakeCooldownHours} ساعت`
                        : "بدون فاصله تنظیم‌شده"}
                    </dd>
                  </div>
                </dl>
                <p>
                  {version.showProgress
                    ? "پیشرفت نمایش داده می‌شود."
                    : "نمایش پیشرفت غیرفعال است."}{" "}
                  {version.allowPreviousNavigation
                    ? "بازگشت به سؤال قبلی مجاز است."
                    : "بازگشت به سؤال قبلی مجاز نیست."}
                </p>
                {version.speakingReviewMode || version.writingReviewMode ? (
                  <p>ممکن است نتیجه به بررسی تکمیلی نیاز داشته باشد.</p>
                ) : null}
                <p>برای شروع، ورود امن لازم است.</p>
                <Link
                  className="ui-button ui-button--primary ui-button--medium"
                  href={`/placement-test/start/${encodeURIComponent(test.slug)}`}
                >
                  شروع یا ادامه آزمون
                </Link>
              </article>
            );
          })}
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
