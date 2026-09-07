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
  let descriptionDocument = legacyDescriptionDocument(course.fullDescription);
  if (course.descriptionDocument) {
    try {
      descriptionDocument = parseCourseDescriptionDocument(
        course.descriptionDocument,
      );
    } catch {
      // Published legacy records remain readable without interpreting arbitrary markup.
    }
  }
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
        <div>
          <p className="home-eyebrow">{course.category.title}</p>
          <h1>{course.title}</h1>
          {course.shortDescription ? (
            <p className="description">{course.shortDescription}</p>
          ) : null}
          <ul className="catalog-detail__meta">
            {course.modes.map(({ mode }) => (
              <li key={mode}>{modeLabels[mode]}</li>
            ))}
            {course.level ? <li>{course.level}</li> : null}
            {course.durationText ? <li>{course.durationText}</li> : null}
          </ul>
          {price ? <strong>{price}</strong> : null}
        </div>
        {course.coverMedia ? (
          <Image
            priority
            src={course.coverMedia.publicUrl}
            width={course.coverMedia.width}
            height={course.coverMedia.height}
            sizes="(max-width: 48rem) 100vw, 50vw"
            alt={
              course.coverMedia.isDecorative
                ? ""
                : (course.coverMedia.altText ?? "")
            }
          />
        ) : (
          <div className="catalog-media-fallback" aria-hidden="true">
            لینگوویز
          </div>
        )}
      </header>
      {descriptionDocument.blocks.length ? (
        <section className="catalog-detail__section">
          <h2>درباره دوره</h2>
          <CourseDescription document={descriptionDocument} />
        </section>
      ) : null}
      {course.goal || course.audience || course.suitableAgeText ? (
        <section className="catalog-detail__section">
          <h2>هدف و مخاطب</h2>
          {course.goal ? (
            <>
              <h3>هدف</h3>
              <p>{course.goal}</p>
            </>
          ) : null}
          {course.audience ? (
            <>
              <h3>مخاطب</h3>
              <p>{course.audience}</p>
            </>
          ) : null}
          {course.suitableAgeText ? (
            <>
              <h3>سن مناسب</h3>
              <p>{course.suitableAgeText}</p>
            </>
          ) : null}
        </section>
      ) : null}
      {course.outcomes.length ? (
        <section className="catalog-detail__section">
          <h2>دستاوردها</h2>
          <ul>
            {course.outcomes.map((item) => (
              <li key={item.id}>{item.text}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {course.syllabusItems.length ? (
        <section className="catalog-detail__section">
          <h2>سرفصل‌ها</h2>
          <ol>
            {course.syllabusItems.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong>
                {item.description ? <p>{item.description}</p> : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      {course.books.length || course.prerequisites.length ? (
        <section className="catalog-detail__section">
          <h2>منابع و پیش‌نیازها</h2>
          {course.books.length ? (
            <>
              <h3>کتاب‌ها</h3>
              <ul>
                {course.books.map((item) => (
                  <li key={item.id}>
                    {item.title}
                    {item.author ? ` — ${item.author}` : ""}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {course.prerequisites.length ? (
            <>
              <h3>پیش‌نیازها</h3>
              <ul>
                {course.prerequisites.map((item) => (
                  <li key={item.id}>{item.text}</li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      ) : null}
      {course.schedules.length ? (
        <section className="catalog-detail__section">
          <h2>برنامه کلاس</h2>
          <ul>
            {course.schedules.map((item) => (
              <li key={item.id}>
                {days[item.dayOfWeek]}، {time(item.startMinutes)} تا{" "}
                {time(item.endMinutes)}، از{" "}
                <time dateTime={item.startDate.toISOString().slice(0, 10)}>
                  {item.startDate.toLocaleDateString("fa-IR")}
                </time>
                {publicBranchesEnabled && item.branch?.status === "PUBLISHED"
                  ? ` · ${item.branch.title}`
                  : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {course.instructors.length ? (
        <section className="catalog-detail__section">
          <h2>مدرس‌ها</h2>
          <div className="catalog-detail__people">
            {course.instructors.map(({ instructor }) => (
              <article key={instructor.slug}>
                <h3>
                  <Link href={`/instructors/${instructor.slug}`}>
                    {instructor.displayName}
                  </Link>
                </h3>
                {instructor.shortBio ? <p>{instructor.shortBio}</p> : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {course.galleryItems.length ? (
        <section className="catalog-detail__section">
          <h2>گالری</h2>
          <div className="catalog-course-grid">
            {course.galleryItems.map(({ media }) => (
              <Image
                key={media.id}
                src={media.publicUrl}
                width={media.width}
                height={media.height}
                sizes="(max-width: 48rem) 100vw, 33vw"
                alt={media.isDecorative ? "" : (media.altText ?? "")}
              />
            ))}
          </div>
        </section>
      ) : null}
      <section className="catalog-detail__cta">
        <h2>گام بعدی</h2>
        <p>
          {course.registrationInstructions ??
            "برای بررسی شرایط دوره و مسیر مناسب با لینگوویز گفت‌وگو کنید."}
        </p>
        <Link
          className="ui-button ui-button--primary ui-button--medium"
          href="/contact"
        >
          درخواست مشاوره
        </Link>
      </section>
    </article>
  );
}
