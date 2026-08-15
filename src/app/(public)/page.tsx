import type { Metadata } from "next";
import Link from "next/link";

import { officialBrand } from "@/config/brand";
import { getPublicEnvironment } from "@/config/env";
import { publicRoutes } from "@/config/public-site";
import {
  audiences,
  corporateServices,
  courseCategories,
  differentiators,
  finalActions,
  hero,
  journey,
  learningFormats,
} from "@/features/homepage/content/homepage-content";
import type { HomepageCard } from "@/features/homepage/types";
import { formatContentDate } from "@/features/content/domain/presentation";
import {
  getLatestPublishedBlogPosts,
  getPublishedTestimonials,
} from "@/features/content/infrastructure/queries";
import { cachePublicData } from "@/server/cache/public-data";

import "./homepage.css";

const getCachedHomepageArticles = cachePublicData(
  getLatestPublishedBlogPosts,
  "homepage-latest-blog-posts",
);
const getCachedHomepageTestimonials = cachePublicData(
  getPublishedTestimonials,
  "homepage-testimonials",
);
export const dynamic = "force-dynamic";

const title = "آکادمی زبان لینگوویز | آموزش حضوری و آنلاین";
const description =
  "لینگوویز؛ مسیرهای آموزش زبان حضوری، آنلاین و خصوصی برای کودکان، نوجوانان، بزرگسالان و سازمان‌ها.";

export function generateMetadata(): Metadata {
  const canonical = new URL("/", getPublicEnvironment().appUrl);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: officialBrand.englishName,
      locale: "fa_IR",
      type: "website",
    },
    twitter: { card: "summary", title, description },
  };
}

function SectionHeading({
  eyebrow,
  title,
  description: copy,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <header className="home-section__heading">
      <p className="home-eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      {copy ? <p>{copy}</p> : null}
    </header>
  );
}

function CardGrid({
  items,
  className = "",
}: {
  items: readonly HomepageCard[];
  className?: string;
}) {
  return (
    <div className={`home-card-grid ${className}`.trim()}>
      {items.map((item) => (
        <article className="home-card" key={item.id}>
          <span className="home-card__mark" aria-hidden="true" />
          <h3>{item.title}</h3>
          <p>{item.description}</p>
          {item.link ? (
            <Link className="home-text-link" href={item.link.href}>
              {item.link.label}
              <span aria-hidden="true"> ←</span>
            </Link>
          ) : null}
        </article>
      ))}
    </div>
  );
}

function JsonLd() {
  const appUrl = getPublicEnvironment().appUrl;
  const url = new URL("/", appUrl).href;
  const data = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: officialBrand.persianName,
    alternateName: officialBrand.englishName,
    url,
    logo: new URL(officialBrand.logoPath, appUrl).href,
    description,
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export default async function Home() {
  const [articles, testimonials] = await Promise.all([
    getCachedHomepageArticles(3),
    getCachedHomepageTestimonials(6),
  ]);
  return (
    <>
      <JsonLd />
      <section className="home-hero" aria-labelledby="home-title">
        <div className="ui-container home-hero__grid">
          <div className="home-hero__content">
            <p className="home-eyebrow">{hero.eyebrow}</p>
            <h1 id="home-title">{hero.title}</h1>
            <p className="home-hero__slogan" dir="ltr">
              <bdi>{hero.slogan}</bdi>
            </p>
            <p className="home-hero__description">{hero.description}</p>
            <div className="home-actions">
              <Link
                className="ui-button ui-button--secondary ui-button--large"
                href={hero.primary.href}
              >
                {hero.primary.label}
              </Link>
              <Link
                className="ui-button ui-button--outline ui-button--large home-button-on-dark"
                href={hero.secondary.href}
              >
                {hero.secondary.label}
              </Link>
            </div>
          </div>
          <div className="home-hero__visual" aria-hidden="true">
            <div className="language-orbit language-orbit--one">
              <span>فا</span>
              <span>EN</span>
            </div>
            <div className="language-orbit language-orbit--two">
              <span>DE</span>
              <span>FR</span>
            </div>
            <div className="language-core">
              <strong>لینگوویز</strong>
              <small>ارتباط با جهان</small>
            </div>
          </div>
        </div>
      </section>

      <section
        className="home-section home-audiences"
        id="audiences"
        aria-labelledby="audiences-title"
      >
        <div className="ui-container">
          <header className="home-section__heading home-section__heading--inline">
            <div>
              <p className="home-eyebrow">برای مسیرهای متفاوت</p>
              <h2 id="audiences-title">یادگیری برای فرد و سازمان</h2>
            </div>
            <p>از نخستین تجربه‌های یادگیری تا ارتباط حرفه‌ای و بین‌المللی.</p>
          </header>
          <CardGrid items={audiences} className="home-card-grid--four" />
        </div>
      </section>

      <section
        className="home-section home-section--alternate"
        id="courses"
        aria-labelledby="courses-title"
      >
        <div className="ui-container">
          <SectionHeading
            eyebrow="مسیرهای آموزشی"
            title="دوره‌ای متناسب با هدف شما"
            description="این دسته‌ها برای آشنایی اولیه با مسیرهای آموزشی‌اند؛ فهرست دوره‌ها فقط گزینه‌های منتشرشده را نمایش می‌دهد."
          />
          <span id="courses-title" className="sr-only">
            دسته‌های دوره
          </span>
          <CardGrid items={courseCategories} />
          <div className="home-section__action">
            <Link
              className="ui-button ui-button--primary ui-button--large"
              href={publicRoutes.courses.href}
            >
              مشاهدهٔ مسیر دوره‌ها
            </Link>
          </div>
        </div>
      </section>

      <section
        className="home-section"
        id="formats"
        aria-labelledby="formats-title"
      >
        <div className="ui-container">
          <SectionHeading
            eyebrow="انتخاب شیوهٔ یادگیری"
            title="حضوری، آنلاین یا خصوصی"
            description="قالب مناسب را بر اساس موقعیت، ریتم و هدف یادگیری خود بررسی کنید."
          />
          <span id="formats-title" className="sr-only">
            شیوه‌های یادگیری
          </span>
          <CardGrid items={learningFormats} className="home-card-grid--three" />
        </div>
      </section>

      <section
        className="home-section home-why"
        id="why"
        aria-labelledby="why-title"
      >
        <div className="ui-container home-split">
          <div>
            <p className="home-eyebrow home-eyebrow--light">چرا لینگوویز؟</p>
            <h2 id="why-title">یادگیری زبان برای ارتباطی فراتر</h2>
            <p>
              رویکرد لینگوویز زبان را فقط یک درس نمی‌بیند؛ مسیر یادگیری باید با
              هدف فرد هماهنگ باشد و به استفادهٔ واقعی از زبان کمک کند.
            </p>
            <Link
              className="home-text-link home-text-link--light"
              href={publicRoutes.about.href}
            >
              بیشتر دربارهٔ رویکرد ما <span aria-hidden="true">←</span>
            </Link>
          </div>
          <div className="home-principles">
            {differentiators.map((item) => (
              <article key={item.id}>
                <span aria-hidden="true">✓</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="home-section"
        id="corporate"
        aria-labelledby="corporate-title"
      >
        <div className="ui-container">
          <SectionHeading
            eyebrow="راهکارهای سازمانی و بین‌المللی"
            title="زبان، ترجمه و تسهیل ارتباط برای سازمان‌ها"
            description="دامنهٔ لینگوویز فراتر از کلاس‌های عمومی است و نیازهای ارتباطی تیم‌ها و تعاملات بین‌المللی را نیز در بر می‌گیرد."
          />
          <span id="corporate-title" className="sr-only">
            خدمات سازمانی
          </span>
          <CardGrid
            items={corporateServices}
            className="home-card-grid--three"
          />
          <div className="home-section__action">
            <Link
              className="ui-button ui-button--primary ui-button--large"
              href={publicRoutes.contact.href}
            >
              درخواست گفت‌وگوی مشاوره‌ای
            </Link>
          </div>
        </div>
      </section>

      <section
        className="home-section home-placement"
        id="placement"
        aria-labelledby="placement-title"
      >
        <div className="ui-container home-placement__content">
          <div>
            <p className="home-eyebrow">آغاز آگاهانه</p>
            <h2 id="placement-title">مسیر یادگیری را از شناخت سطح شروع کنید</h2>
            <p>
              ارزیابی اولیه کمک می‌کند گزینه‌های آموزشی متناسب‌تری را بررسی
              کنید. آزمون‌های منتشرشده با ورود امن در دسترس‌اند و نتیجه در حساب
              شما نگه‌داری می‌شود.
            </p>
          </div>
          <Link
            className="ui-button ui-button--secondary ui-button--large"
            href={publicRoutes.placementTest.href}
          >
            ورود به صفحهٔ تعیین سطح
          </Link>
        </div>
      </section>

      <section
        className="home-section"
        id="journey"
        aria-labelledby="journey-title"
      >
        <div className="ui-container">
          <SectionHeading
            eyebrow="مسیر یادگیری"
            title="چهار گام روشن، بدون وعده‌های غیرواقعی"
          />
          <span id="journey-title" className="sr-only">
            گام‌های مسیر یادگیری
          </span>
          <ol className="home-journey">
            {journey.map((step, index) => (
              <li key={step.title}>
                <span>{index + 1}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        className="home-section home-section--alternate"
        id="instructors"
        aria-labelledby="instructors-title"
      >
        <div className="ui-container home-callout">
          <div>
            <p className="home-eyebrow">استاندارد آموزشی</p>
            <h2 id="instructors-title">مدرس، همراه مسیر یادگیری</h2>
            <p>
              رویکرد آموزشی لینگوویز بر توان هدایت کلاس، ارتباط مؤثر و توجه به
              نیاز زبان‌آموز تأکید دارد. فهرست عمومی فقط مدرس‌های منتشرشده و
              اطلاعات تأییدشدهٔ آن‌ها را نمایش می‌دهد.
            </p>
          </div>
          <Link
            className="ui-button ui-button--outline ui-button--large"
            href={publicRoutes.instructors.href}
          >
            صفحهٔ مدرس‌ها
          </Link>
        </div>
      </section>

      <section
        className="home-section"
        id="trust"
        aria-labelledby="trust-title"
      >
        <div className="ui-container">
          <SectionHeading
            eyebrow="اعتماد بدون عددسازی"
            title="تعهدهایی که مسیر را شکل می‌دهند"
            description="تا زمان تأیید آمار رسمی، به‌جای عددهای نمونه بر اصول قابل اتکای تجربهٔ آموزشی تمرکز می‌کنیم."
          />
          <span id="trust-title" className="sr-only">
            تعهدهای لینگوویز
          </span>
          <div className="home-commitments">
            <p>مسیر متناسب با نیاز</p>
            <p>ارتباط‌محوری</p>
            <p>انعطاف در یادگیری</p>
            <p>بازخورد پیوسته</p>
          </div>
        </div>
      </section>

      <section
        className="home-section home-contact"
        id="contact"
        aria-labelledby="contact-title"
      >
        <div className="ui-container home-split">
          <div>
            <p className="home-eyebrow home-eyebrow--light">آنلاین و حضوری</p>
            <h2 id="contact-title">برای انتخاب مسیر مناسب گفت‌وگو کنیم</h2>
            <p>
              اطلاعات تأییدشدهٔ شعب هنوز منتشر نشده است. برای بررسی نیاز آموزشی
              فردی یا سازمانی از مسیر ارتباط با ما استفاده کنید.
            </p>
            <div className="home-actions">
              <Link
                className="ui-button ui-button--secondary ui-button--large"
                href={publicRoutes.contact.href}
              >
                ارتباط با ما
              </Link>
              <Link
                className="home-text-link home-text-link--light"
                href={publicRoutes.branches.href}
              >
                اطلاعات شعب <span aria-hidden="true">←</span>
              </Link>
            </div>
          </div>
          <div className="home-contact__motif" aria-hidden="true">
            <span>گفت‌وگو</span>
            <span>یادگیری</span>
            <span>ارتباط</span>
          </div>
        </div>
      </section>

      <section
        className="home-section"
        id="editorial"
        aria-labelledby="editorial-title"
      >
        <div className="ui-container">
          <SectionHeading
            eyebrow="مجلهٔ لینگوویز"
            title={
              articles.length
                ? "تازه‌ترین مقاله‌ها"
                : "مطالب آموزشی پس از انتشار محتوای تأییدشده"
            }
            description={
              articles.length
                ? "سه مطلب تازه‌ای که بازبینی و منتشر شده‌اند."
                : "هنوز مقالهٔ واقعی برای نمایش منتشر نشده است."
            }
          />
          {articles.length ? (
            <div className="home-card-grid home-card-grid--three">
              {articles.map((article) => (
                <article className="home-card" key={article.slug}>
                  <p className="content-card__meta">
                    {article.publishedAt
                      ? formatContentDate(article.publishedAt)
                      : null}
                  </p>
                  <h3>{article.title}</h3>
                  <p>{article.excerpt}</p>
                  <Link
                    className="home-text-link"
                    href={`/blog/${article.slug}`}
                  >
                    خواندن مقاله <span aria-hidden="true">←</span>
                  </Link>
                </article>
              ))}
            </div>
          ) : null}
          <div className="home-section__action">
            <Link
              className="ui-button ui-button--outline ui-button--large"
              href={publicRoutes.blog.href}
            >
              رفتن به مجله
            </Link>
          </div>
        </div>
      </section>

      {testimonials.length ? (
        <section
          className="home-section home-section--alternate"
          aria-labelledby="testimonials-title"
        >
          <div className="ui-container">
            <SectionHeading
              eyebrow="تجربه‌های منتشرشده"
              title="آنچه دربارهٔ تجربهٔ یادگیری گفته‌اند"
              description="فقط نقل‌قول‌هایی نمایش داده می‌شوند که انتشارشان توسط تیم محتوا تأیید شده است."
            />
            <div className="testimonial-grid">
              {testimonials.map((item) => (
                <article className="testimonial-card" key={item.id}>
                  <blockquote>
                    <p>{item.quote}</p>
                  </blockquote>
                  {item.displayName || item.context ? (
                    <cite>
                      {[item.displayName, item.context]
                        .filter(Boolean)
                        .join("، ")}
                    </cite>
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section
        className="home-section home-section--alternate"
        id="faq"
        aria-labelledby="faq-title"
      >
        <div className="ui-container home-callout">
          <div>
            <p className="home-eyebrow">راهنمای انتخاب</p>
            <h2 id="faq-title">پرسشی دربارهٔ مسیر یادگیری دارید؟</h2>
            <p>
              پاسخ‌های مربوط به شهریه، زمان‌بندی و سیاست‌ها تنها پس از تأیید
              اطلاعات رسمی منتشر می‌شوند.
            </p>
          </div>
          <Link
            className="ui-button ui-button--outline ui-button--large"
            href={publicRoutes.faq.href}
          >
            صفحهٔ پرسش‌های متداول
          </Link>
        </div>
      </section>

      <section
        className="home-final"
        id="final-cta"
        aria-labelledby="final-title"
      >
        <div className="ui-container">
          <p className="home-eyebrow">گام بعدی</p>
          <h2 id="final-title">آماده‌اید مسیر زبان خود را روشن‌تر کنید؟</h2>
          <div className="home-actions">
            {finalActions.map((action, index) => (
              <Link
                key={action.href}
                className={`ui-button ui-button--large ${index === 0 ? "ui-button--primary" : "ui-button--outline"}`}
                href={action.href}
              >
                {action.label}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
