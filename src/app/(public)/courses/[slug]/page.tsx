import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/public";
import { officialBrand } from "@/config/brand";
import { getPublicEnvironment } from "@/config/env";
import { getPublishedCourse } from "@/features/catalog/infrastructure/queries";
import { formatRial } from "@/features/catalog/domain/money";
import {
  courseHeroIntro,
  legacyDescriptionDocument,
  parseCourseDescriptionDocument,
} from "@/features/catalog/domain/course-rich-text";
import { CourseDescription } from "@/features/catalog/presentation/course-description";
import { cachePublicData } from "@/server/cache/public-data";
import "../../catalog.css";
const getCachedPublishedCourse = cachePublicData(
  getPublishedCourse,
  "published-course",
);
export const dynamic = "force-dynamic";
const modeLabels = {
  ONLINE: "آنلاین",
  IN_PERSON: "حضوری",
  PRIVATE: "خصوصی",
  HYBRID: "ترکیبی",
} as const;
const days = [
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
  "شنبه",
];
const time = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCachedPublishedCourse(slug);
  if (!course)
    return { title: "دوره پیدا نشد", robots: { index: false, follow: false } };
  const canonical = new URL(
    `/courses/${course.slug}`,
    getPublicEnvironment().appUrl,
  );
  return {
    title: course.seoTitle ?? course.title,
    description: course.seoDescription ?? course.shortDescription ?? undefined,
    alternates: { canonical },
    openGraph: {
      title: course.seoTitle ?? course.title,
      description:
        course.seoDescription ?? course.shortDescription ?? undefined,
      url: canonical,
      locale: "fa_IR",
      type: "website",
      ...(course.coverMedia
        ? {
            images: [
              {
                url: course.coverMedia.publicUrl,
                width: course.coverMedia.width,
                height: course.coverMedia.height,
                alt: course.coverMedia.altText ?? "",
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary",
      title: course.seoTitle ?? course.title,
      description:
        course.seoDescription ?? course.shortDescription ?? undefined,
    },
  };
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { publicBranchesEnabled } = getPublicEnvironment();
  const course = await getCachedPublishedCourse(slug);
  if (!course) notFound();
  const price =
    course.pricingType === "CONTACT"
      ? "شهریه پس از مشاوره"
      : course.priceRial !== null
        ? formatRial(course.priceRial)
        : course.priceMinor && course.currency
          ? `${new Intl.NumberFormat("fa-IR").format(course.discountPriceMinor ?? course.priceMinor)} ${course.currency}`
          : null;
  const formatNumber = (value: number) =>
    new Intl.NumberFormat("fa-IR").format(value);
  const deliveryModes = course.modes.map(({ mode }) => modeLabels[mode]);
  const courseStructure = [
    course.durationText,
    course.sessionCount ? `${formatNumber(course.sessionCount)} جلسه` : null,
  ].filter(Boolean);
  const hasHeroMetadata = Boolean(
    deliveryModes.length || course.level || courseStructure.length || price,
  );
  let hasDescription = Boolean(course.fullDescription?.trim());
  let descriptionDocument = legacyDescriptionDocument(course.fullDescription);
  if (course.descriptionDocument) {
    try {
      descriptionDocument = parseCourseDescriptionDocument(
        course.descriptionDocument,
      );
      hasDescription = true;
    } catch {
      // Published legacy records remain readable without interpreting arbitrary markup.
    }
  }
  const heroIntro = courseHeroIntro(
    course.shortDescription,
    hasDescription ? descriptionDocument : null,
  );
  const schema = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.shortDescription ?? course.fullDescription ?? undefined,
    provider: {
      "@type": "EducationalOrganization",
      name: officialBrand.persianName,
      alternateName: officialBrand.englishName,
      logo: new URL(officialBrand.logoPath, getPublicEnvironment().appUrl).href,
    },
    url: new URL(`/courses/${course.slug}`, getPublicEnvironment().appUrl).href,
  };
  return (
    <article className="catalog-detail ui-container">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <Breadcrumbs
        items={[
          { label: "خانه", href: "/" },
          { label: "دوره‌ها", href: "/courses" },
          ...(course.courseLanguage?.isActive
            ? [
                {
                  label: course.courseLanguage.title,
                  href: `/courses/language/${course.courseLanguage.slug}`,
                },
              ]
            : []),
          { label: course.title, href: `/courses/${course.slug}` },
        ]}
      />
      <header className="catalog-detail__hero">
        <div className="catalog-detail__hero-content">
          <div className="catalog-detail__badges" aria-label="دسته‌بندی دوره">
            {course.courseLanguage?.isActive ? (
              <Link href={`/courses/language/${course.courseLanguage.slug}`}>
                {course.courseLanguage.title}
              </Link>
            ) : null}
            <span>{course.category.title}</span>
          </div>
          <h1>{course.title}</h1>
          {heroIntro ? (
            <div className="catalog-detail__intro">
              <p>{heroIntro}</p>
              {hasDescription ? (
                <a
                  className="catalog-detail__description-link"
                  href="#course-description"
                >
                  مشاهده توضیحات کامل
                  <span aria-hidden="true">↓</span>
                </a>
              ) : null}
            </div>
          ) : null}
          {hasHeroMetadata ? (
            <dl className="catalog-detail__meta">
              {deliveryModes.length ? (
                <div>
                  <dt>نحوه برگزاری</dt>
                  <dd>{deliveryModes.join("، ")}</dd>
                </div>
              ) : null}
              {course.level ? (
                <div>
                  <dt>سطح دوره</dt>
                  <dd>{course.level}</dd>
                </div>
              ) : null}
              {courseStructure.length ? (
                <div>
                  <dt>ساختار دوره</dt>
                  <dd>{courseStructure.join(" · ")}</dd>
                </div>
              ) : null}
              {price ? (
                <div className="catalog-detail__price">
                  <dt>شهریه</dt>
                  <dd>{price}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          <div className="catalog-detail__hero-actions">
            <Link
              className="ui-button ui-button--secondary ui-button--large"
              href="/placement-test"
            >
              شروع تعیین سطح
            </Link>
            <Link
              className="ui-button ui-button--outline ui-button--large"
              href="/contact"
            >
              درخواست مشاوره
            </Link>
          </div>
        </div>
        <div className="catalog-detail__cover-stage">
          <div className="catalog-detail__cover-frame">
            {course.coverMedia ? (
              <Image
                loading="eager"
                fetchPriority="high"
                src={course.coverMedia.publicUrl}
                width={course.coverMedia.width}
                height={course.coverMedia.height}
                sizes="(max-width: 63.99rem) 240px, (max-width: 79.99rem) 300px, 360px"
                alt={
                  course.coverMedia.isDecorative
                    ? ""
                    : (course.coverMedia.altText ?? "")
                }
              />
            ) : (
              <div
                className="catalog-detail__cover-fallback"
                aria-hidden="true"
              >
                <span>Lingowhiiz</span>
                <strong>{course.title}</strong>
              </div>
            )}
          </div>
        </div>
      </header>
      <section
        className="catalog-detail__journey"
        aria-label="مسیر انتخاب دوره"
      >
        <div>
          <span aria-hidden="true">۱</span>
          <p>
            <strong>تعیین سطح</strong>
            <small>شناخت سطح فعلی زبان</small>
          </p>
        </div>
        <div>
          <span aria-hidden="true">۲</span>
          <p>
            <strong>بررسی نتیجه</strong>
            <small>مشاهده مسیر پیشنهادی</small>
          </p>
        </div>
        <div>
          <span aria-hidden="true">۳</span>
          <p>
            <strong>انتخاب دوره</strong>
            <small>ادامه مسیر پس از بررسی</small>
          </p>
        </div>
      </section>
      <div className="catalog-detail__body">
        <div className="catalog-detail__content">
          {hasDescription && descriptionDocument.blocks.length ? (
            <section
              className="catalog-detail__section"
              id="course-description"
            >
              <h2>درباره این دوره</h2>
              <CourseDescription document={descriptionDocument} />
            </section>
          ) : null}
          {course.goal || course.audience || course.suitableAgeText ? (
            <section className="catalog-detail__section">
              <h2>هدف و مخاطب</h2>
              <div className="catalog-detail__facts">
                {course.goal ? (
                  <div>
                    <h3>هدف دوره</h3>
                    <p>{course.goal}</p>
                  </div>
                ) : null}
                {course.audience ? (
                  <div>
                    <h3>این دوره برای چه کسانی است؟</h3>
                    <p>{course.audience}</p>
                  </div>
                ) : null}
                {course.suitableAgeText ? (
                  <div>
                    <h3>سن مناسب</h3>
                    <p>{course.suitableAgeText}</p>
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}
          {course.outcomes.length ? (
            <section className="catalog-detail__section">
              <h2>دستاوردهای دوره</h2>
              <ul className="catalog-detail__check-list">
                {course.outcomes.map((item) => (
                  <li key={item.id}>{item.text}</li>
                ))}
              </ul>
            </section>
          ) : null}
          {course.syllabusItems.length ? (
            <section className="catalog-detail__section">
              <h2>سرفصل‌های دوره</h2>
              <ol className="catalog-detail__syllabus">
                {course.syllabusItems.map((item, index) => (
                  <li key={item.id}>
                    {item.description ? (
                      <details>
                        <summary>
                          <span>{formatNumber(index + 1)}</span>
                          <strong>{item.title}</strong>
                        </summary>
                        <p>{item.description}</p>
                      </details>
                    ) : (
                      <div>
                        <span>{formatNumber(index + 1)}</span>
                        <strong>{item.title}</strong>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
          {course.books.length || course.prerequisites.length ? (
            <section className="catalog-detail__section">
              <h2>منابع و پیش‌نیازها</h2>
              <div className="catalog-detail__split-lists">
                {course.books.length ? (
                  <div>
                    <h3>کتاب‌ها و منابع</h3>
                    <ul>
                      {course.books.map((item) => (
                        <li key={item.id}>
                          {item.title}
                          {item.author ? ` — ${item.author}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {course.prerequisites.length ? (
                  <div>
                    <h3>پیش‌نیازها</h3>
                    <ul>
                      {course.prerequisites.map((item) => (
                        <li key={item.id}>{item.text}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}
          {course.schedules.length ? (
            <section className="catalog-detail__section">
              <h2>برنامه کلاس</h2>
              <ul className="catalog-detail__schedule">
                {course.schedules.map((item) => (
                  <li key={item.id}>
                    <strong>{days[item.dayOfWeek]}</strong>
                    <span>
                      {time(item.startMinutes)} تا {time(item.endMinutes)}
                    </span>
                    <span>
                      شروع از{" "}
                      <time
                        dateTime={item.startDate.toISOString().slice(0, 10)}
                      >
                        {item.startDate.toLocaleDateString("fa-IR")}
                      </time>
                    </span>
                    {publicBranchesEnabled &&
                    item.branch?.status === "PUBLISHED" ? (
                      <span>{item.branch.title}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {course.instructors.length ? (
            <section className="catalog-detail__section">
              <h2>مدرس‌های دوره</h2>
              <div className="catalog-detail__people">
                {course.instructors.map(({ instructor }) => (
                  <article key={instructor.slug}>
                    {instructor.profileMedia ? (
                      <Image
                        src={instructor.profileMedia.publicUrl}
                        width={instructor.profileMedia.width}
                        height={instructor.profileMedia.height}
                        sizes="72px"
                        alt={
                          instructor.profileMedia.isDecorative
                            ? ""
                            : (instructor.profileMedia.altText ?? "")
                        }
                      />
                    ) : null}
                    <div>
                      <h3>
                        <Link href={`/instructors/${instructor.slug}`}>
                          {instructor.displayName}
                        </Link>
                      </h3>
                      {instructor.shortBio ? (
                        <p>{instructor.shortBio}</p>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
          {course.galleryItems.length ? (
            <section className="catalog-detail__section">
              <h2>گالری دوره</h2>
              <div className="catalog-detail__gallery">
                {course.galleryItems.map(({ media }) => (
                  <Image
                    key={media.id}
                    src={media.publicUrl}
                    width={media.width}
                    height={media.height}
                    sizes="(max-width: 47.99rem) 100vw, (max-width: 69.99rem) 50vw, 30vw"
                    alt={media.isDecorative ? "" : (media.altText ?? "")}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </div>
        <aside
          className="catalog-detail__sidebar"
          aria-label="راهنمای انتخاب دوره"
        >
          <div className="catalog-detail__sidebar-card">
            <p className="home-eyebrow">انتخاب آگاهانه</p>
            <h2>هنوز از انتخاب این دوره مطمئن نیستید؟</h2>
            <p>
              با تعیین سطح، نتیجه خود را ببینید و مسیر مناسب‌تری را بررسی کنید.
            </p>
            <Link
              className="ui-button ui-button--secondary ui-button--large"
              href="/placement-test"
            >
              شروع تعیین سطح
            </Link>
            <Link
              className="ui-button ui-button--outline ui-button--large"
              href="/contact"
            >
              درخواست مشاوره
            </Link>
          </div>
        </aside>
      </div>
      <section className="catalog-detail__cta">
        <div>
          <p className="home-eyebrow">گام بعدی</p>
          <h2>اول سطح خود را بشناسید، بعد مسیرتان را انتخاب کنید.</h2>
          <p>
            {course.registrationInstructions ??
              "نتیجه تعیین سطح و اطلاعات منتشرشده دوره، نقطه شروع تصمیم‌گیری شماست."}
          </p>
        </div>
        <div>
          <Link
            className="ui-button ui-button--secondary ui-button--large"
            href="/placement-test"
          >
            شروع تعیین سطح
          </Link>
          <Link
            className="ui-button ui-button--outline ui-button--large"
            href="/contact"
          >
            درخواست مشاوره
          </Link>
        </div>
      </section>
    </article>
  );
}
