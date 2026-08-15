import type { Metadata } from "next";

import { Breadcrumbs, StructuredData } from "@/components/public";
import { createPublicMetadata } from "@/config/metadata";
import { getPublishedFaqItems } from "@/features/content/infrastructure/queries";
import { cachePublicData } from "@/server/cache/public-data";

const getCachedPublishedFaqItems = cachePublicData(
  getPublishedFaqItems,
  "published-faq-items",
);
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return createPublicMetadata({
    title: "پرسش‌های متداول",
    description: "پاسخ‌های رسمی و منتشرشدهٔ لینگوویز به پرسش‌های متداول.",
    path: "/faq",
  });
}

export default async function FaqPage() {
  const items = await getCachedPublishedFaqItems();
  return (
    <div className="content-page ui-container">
      <Breadcrumbs
        items={[
          { label: "خانه", href: "/" },
          { label: "پرسش‌های متداول", href: "/faq" },
        ]}
      />
      {items.length ? (
        <StructuredData
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: items.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: { "@type": "Answer", text: item.answer },
            })),
          }}
        />
      ) : null}
      <header className="content-hero">
        <p className="home-eyebrow">راهنمای لینگوویز</p>
        <h1>پرسش‌های متداول</h1>
        <p>پاسخ‌های این صفحه پس از بررسی و انتشار رسمی نمایش داده می‌شوند.</p>
      </header>
      {items.length ? (
        <section className="faq-list" aria-label="پرسش‌ها و پاسخ‌ها">
          {items.map((item) => (
            <details key={item.id}>
              <summary tabIndex={0}>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </section>
      ) : (
        <div className="content-empty">
          <h2>هنوز پرسشی منتشر نشده است</h2>
          <p>
            اطلاعات رسمی پس از تأیید در این بخش قرار می‌گیرد. برای پرسش فعلی
            می‌توانید از صفحهٔ ارتباط با ما استفاده کنید.
          </p>
        </div>
      )}
    </div>
  );
}
