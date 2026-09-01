import Link from "next/link";
import type { Metadata } from "next";

import { createPublicMetadata } from "@/config/metadata";
import { publicRoutes } from "@/config/public-site";
import { getPublishedPlacementIntroductions } from "@/features/placement/infrastructure/learner-queries";
import { cachePublicData } from "@/server/cache/public-data";

const getCachedPublishedPlacementIntroductions = cachePublicData(
  () => getPublishedPlacementIntroductions(),
  "published-placement-introductions",
);
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return createPublicMetadata({
    title: publicRoutes.placementTest.label,
    description: publicRoutes.placementTest.description,
    path: "/placement-test",
  });
}

export default async function Page() {
  const tests = await getCachedPublishedPlacementIntroductions();
  return (
    <div className="placement-shell">
      <header className="placement-intro-header">
        <p className="placement-kicker">ارزیابی دقیق و مدیریت‌شده</p>
        <h1>{publicRoutes.placementTest.label}</h1>
        <p>{publicRoutes.placementTest.description}</p>
      </header>
      {tests.length ? (
        <div className="placement-test-list">
          {tests.map((test) => {
            const version = test.publishedVersion!;
            return (
              <article
                className="placement-card placement-intro-card"
                key={test.slug}
              >
                <div className="placement-intro-card__heading">
                  <p className="placement-kicker">تعیین سطح</p>
                  <h2>{test.title}</h2>
                  {test.shortDescription ? (
                    <p className="placement-intro-card__description">
                      {test.shortDescription}
                    </p>
                  ) : null}
                </div>
                <p className="placement-intro-card__instructions">
                  {version.instructions}
                </p>
                <dl className="placement-facts">
                  <div>
                    <dt>تعداد سؤال</dt>
                    <dd>{version._count.questions.toLocaleString("fa-IR")}</dd>
                  </div>
                  <div>
                    <dt>حداکثر امتیاز</dt>
                    <dd>{version.maximumScore.toLocaleString("fa-IR")}</dd>
                  </div>
                  {version.timeLimitMinutes ? (
                    <div>
                      <dt>زمان آزمون</dt>
                      <dd>
                        {version.timeLimitMinutes.toLocaleString("fa-IR")} دقیقه
                      </dd>
                    </div>
                  ) : null}
                </dl>
                <p className="placement-intro-card__note">
                  پاسخ‌ها به‌صورت امن ذخیره می‌شوند و برای شروع ورود به حساب
                  لازم است.
                </p>
                <Link
                  className="ui-button ui-button--primary ui-button--medium"
                  href={`/placement-test/start/${encodeURIComponent(test.slug)}`}
                >
                  شروع آزمون
                </Link>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="placement-card placement-empty">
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
