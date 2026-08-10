import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicEnvironment } from "@/config/env";
import { getPublishedInstructor } from "@/features/catalog/infrastructure/queries";
import { cachePublicData } from "@/server/cache/public-data";
import "../../catalog.css";
const getCachedPublishedInstructor = cachePublicData(
  getPublishedInstructor,
  "published-instructor",
);
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getCachedPublishedInstructor(slug);
  if (!item) return { title: "مدرس پیدا نشد", robots: { index: false } };
  return {
    title: item.seoTitle ?? item.displayName,
    description: item.seoDescription ?? item.shortBio ?? undefined,
    alternates: {
      canonical: new URL(
        `/instructors/${item.slug}`,
        getPublicEnvironment().appUrl,
      ),
    },
  };
}
export default async function InstructorDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getCachedPublishedInstructor(slug);
  if (!item) notFound();
  return (
    <article className="catalog-detail ui-container">
      <nav aria-label="مسیر صفحه">
        <Link href="/">خانه</Link> / <Link href="/instructors">مدرس‌ها</Link> /{" "}
        <span aria-current="page">{item.displayName}</span>
      </nav>
      <header className="catalog-detail__hero">
        <div>
          <p className="home-eyebrow">مدرس لینگوویز</p>
          <h1>{item.displayName}</h1>
          {item.shortBio ? (
            <p className="description">{item.shortBio}</p>
          ) : null}
        </div>
        {item.profileMedia ? (
          <Image
            priority
            src={item.profileMedia.publicUrl}
            width={item.profileMedia.width}
            height={item.profileMedia.height}
            sizes="(max-width: 48rem) 100vw, 50vw"
            alt={
              item.profileMedia.isDecorative
                ? ""
                : (item.profileMedia.altText ?? "")
            }
          />
        ) : (
          <div className="catalog-person-fallback" aria-hidden="true">
            ل
          </div>
        )}
      </header>
      {item.biography ? (
        <section className="catalog-detail__section">
          <h2>زندگی‌نامه</h2>
          <p>{item.biography}</p>
        </section>
      ) : null}
      {item.experienceSummary || item.yearsOfExperience ? (
        <section className="catalog-detail__section">
          <h2>تجربه آموزشی</h2>
          {item.experienceSummary ? <p>{item.experienceSummary}</p> : null}
          {item.yearsOfExperience ? (
            <p>{item.yearsOfExperience} سال تجربه تأییدشده</p>
          ) : null}
        </section>
      ) : null}
      {item.expertise.length ? (
        <section className="catalog-detail__section">
          <h2>تخصص‌ها</h2>
          <ul>
            {item.expertise.map((expertise) => (
              <li key={expertise.id}>
                <strong>{expertise.title}</strong>
                {expertise.description ? ` — ${expertise.description}` : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {item.certificates.length ? (
        <section className="catalog-detail__section">
          <h2>مدارک اعلام‌شده</h2>
          <p>نمایش این اطلاعات به معنی راستی‌آزمایی مستقل توسط سامانه نیست.</p>
          <ul>
            {item.certificates.map((certificate) => (
              <li key={certificate.id}>
                {certificate.title}
                {certificate.issuer ? ` — ${certificate.issuer}` : ""}
                {certificate.issueYear ? ` (${certificate.issueYear})` : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {item.courses.length ? (
        <section className="catalog-detail__section">
          <h2>دوره‌های منتشرشده</h2>
          <div className="catalog-detail__people">
            {item.courses.map(({ course }) => (
              <article key={course.slug}>
                <h3>
                  <Link href={`/courses/${course.slug}`}>{course.title}</Link>
                </h3>
                {course.shortDescription ? (
                  <p>{course.shortDescription}</p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
