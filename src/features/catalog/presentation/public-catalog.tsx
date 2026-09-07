import Image from "next/image";
import Link from "next/link";

import type {
  getPublicCourses,
  getPublishedInstructors,
  listPublicCourseLanguages,
} from "../infrastructure/queries";
import { formatRial } from "../domain/money";
import { Pagination } from "./pagination";

type CourseResult = Awaited<ReturnType<typeof getPublicCourses>>;
const modeLabels = {
  ONLINE: "آنلاین",
  IN_PERSON: "حضوری",
  PRIVATE: "خصوصی",
  HYBRID: "ترکیبی",
} as const;

type LanguageResult = Awaited<ReturnType<typeof listPublicCourseLanguages>>;

export function PublicLanguageCatalog({
  languages,
}: {
  languages: LanguageResult;
}) {
  return (
    <main className="catalog-public ui-container">
      <header className="catalog-public__header catalog-language-header">
        <p className="home-eyebrow">دوره‌های زبان</p>
        <h1>زبان موردنظر خود را انتخاب کنید</h1>
        <p>
          برای دیدن دوره‌ها و دسته‌بندی‌های مرتبط، ابتدا مسیر زبان را انتخاب
          کنید.
        </p>
      </header>
      {languages.length ? (
        <div className="catalog-language-grid">
          {languages.map((language) => (
            <article className="catalog-language-card" key={language.id}>
              <Link
                aria-label={`مشاهده دوره‌های زبان ${language.title}`}
                className="catalog-language-card__link"
                href={`/courses/language/${language.slug}`}
              >
                <span className="catalog-language-card__media">
                  <Image
                    alt={`پرچم زبان ${language.title}`}
                    height={128}
                    sizes="(max-width: 47.99rem) 38vw, (max-width: 69.99rem) 24vw, 14rem"
                    src={language.imagePath}
                    width={128}
                  />
                </span>
                <span className="catalog-language-card__content">
                  <h2>{language.title}</h2>
                  <span>
                    {new Intl.NumberFormat("fa-IR").format(
                      language._count.courses,
                    )}{" "}
                    دوره منتشرشده
                  </span>
                </span>
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-truthful-empty">
          <h2>هنوز زبان فعالی منتشر نشده است</h2>
          <p>
            پس از آماده‌شدن مسیرهای آموزشی، زبان‌ها در این بخش نمایش داده
            می‌شوند.
          </p>
        </div>
      )}
    </main>
  );
}

function priceLabel(course: CourseResult["items"][number]) {
  if (course.pricingType === "CONTACT") return "شهریه پس از مشاوره";
  if (course.priceRial !== null) return formatRial(course.priceRial);
  const value = course.discountPriceMinor ?? course.priceMinor;
  if (!value || !course.currency) return null;
  return `${new Intl.NumberFormat("fa-IR").format(value)} ${course.currency}`;
}

export function PublicCourseCatalog({
  result,
  filters,
  title,
  description,
}: {
  result: CourseResult;
  filters: {
    q: string;
    category: string;
    mode: string;
    level: string;
    sort: string;
  };
  title: string;
  description: string;
}) {
  const params = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value),
  );
  return (
    <div className="catalog-public ui-container">
      <header className="catalog-public__header">
        <p className="home-eyebrow">کاتالوگ آموزشی</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </header>
      <form className="catalog-public__filters">
        <label>
          جست‌وجو
          <input className="ui-input" name="q" defaultValue={filters.q} />
        </label>
        {result.categories.length ? (
          <label>
            دسته
            <select
              className="ui-select"
              name="category"
              defaultValue={filters.category}
            >
              <option value="">همه دسته‌ها</option>
              {result.categories.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label>
          شیوه
          <select className="ui-select" name="mode" defaultValue={filters.mode}>
            <option value="">همه شیوه‌ها</option>
            <option value="ONLINE">آنلاین</option>
            <option value="IN_PERSON">حضوری</option>
            <option value="PRIVATE">خصوصی</option>
            <option value="HYBRID">ترکیبی</option>
          </select>
        </label>
        {result.levels.length ? (
          <label>
            سطح
            <select
              className="ui-select"
              name="level"
              defaultValue={filters.level}
            >
              <option value="">همه سطح‌ها</option>
              {result.levels.map((level) => (
                <option key={level}>{level}</option>
              ))}
            </select>
          </label>
        ) : null}
        <button className="ui-button ui-button--primary ui-button--medium">
          اعمال فیلتر
        </button>
      </form>
      {result.items.length ? (
        <div className="catalog-course-grid">
          {result.items.map((course) => (
            <article
              className="catalog-course-card catalog-course-card--course"
              key={course.id}
            >
              <Link
                className="catalog-course-card__link"
                href={`/courses/${course.slug}`}
              >
                <div className="catalog-course-card__media">
                  {course.coverMedia ? (
                    <Image
                      src={course.coverMedia.publicUrl}
                      width={course.coverMedia.width}
                      height={course.coverMedia.height}
                      sizes="(max-width: 48rem) 100vw, 33vw"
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
                </div>
                <div className="catalog-course-card__content">
                  <h2>{course.title}</h2>
                  {course.summary ? (
                    <p className="catalog-course-card__summary">
                      {course.summary}
                    </p>
                  ) : null}
                  <p className="catalog-card-meta">
                    {course.category.title} ·{" "}
                    {course.modes
                      .map(({ mode }) => modeLabels[mode])
                      .join("، ")}
                  </p>
                  {priceLabel(course) ? (
                    <strong>{priceLabel(course)}</strong>
                  ) : null}
                  <span className="catalog-card-link">
                    مشاهده جزئیات دوره <span aria-hidden="true">←</span>
                  </span>
                </div>
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-truthful-empty">
          <h2>هنوز دورهٔ منتشرشده‌ای در این بخش وجود ندارد</h2>
          <p>
            اطلاعات ناقص یا پیش‌نویس نمایش داده نمی‌شود. برای بررسی مسیر مناسب
            می‌توانید با لینگوویز گفت‌وگو کنید.
          </p>
          <div>
            <Link
              className="ui-button ui-button--primary ui-button--medium"
              href="/contact"
            >
              ارتباط با ما
            </Link>
            <Link
              className="ui-button ui-button--outline ui-button--medium"
              href="/placement-test"
            >
              تعیین سطح
            </Link>
          </div>
        </div>
      )}
      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        params={params}
      />
    </div>
  );
}

type InstructorResult = Awaited<ReturnType<typeof getPublishedInstructors>>;
export function PublicInstructorCatalog({
  result,
  q,
}: {
  result: InstructorResult;
  q: string;
}) {
  return (
    <div className="catalog-public ui-container">
      <header className="catalog-public__header">
        <p className="home-eyebrow">مدرس‌های لینگوویز</p>
        <h1>مدرس‌ها</h1>
        <p>پروفایل مدرس‌ها تنها پس از تأیید و انتشار مالک نمایش داده می‌شود.</p>
      </header>
      <form className="catalog-public__filters catalog-public__filters--compact">
        <label>
          جست‌وجوی نام
          <input className="ui-input" name="q" defaultValue={q} />
        </label>
        <button className="ui-button ui-button--primary ui-button--medium">
          جست‌وجو
        </button>
      </form>
      {result.items.length ? (
        <div className="catalog-instructor-grid">
          {result.items.map((item) => (
            <article key={item.slug}>
              {item.profileMedia ? (
                <div className="catalog-instructor-card__media">
                  <Image
                    src={item.profileMedia.publicUrl}
                    width={item.profileMedia.width}
                    height={item.profileMedia.height}
                    sizes="(max-width: 48rem) 100vw, 25vw"
                    alt={
                      item.profileMedia.isDecorative
                        ? ""
                        : (item.profileMedia.altText ?? "")
                    }
                  />
                </div>
              ) : (
                <div className="catalog-person-fallback" aria-hidden="true">
                  ل
                </div>
              )}
              <h2>
                <Link href={`/instructors/${item.slug}`}>
                  {item.displayName}
                </Link>
              </h2>
              {item.shortBio ? <p>{item.shortBio}</p> : null}
              {item.expertise.length ? (
                <ul>
                  {item.expertise.map((expertise) => (
                    <li key={expertise.id}>{expertise.title}</li>
                  ))}
                </ul>
              ) : null}
              <Link href={`/instructors/${item.slug}`}>مشاهده پروفایل</Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-truthful-empty">
          <h2>هنوز پروفایل تأییدشده‌ای منتشر نشده است</h2>
          <p>از نمایش نام، تصویر یا مدرک غیرواقعی خودداری می‌کنیم.</p>
          <Link
            className="ui-button ui-button--primary ui-button--medium"
            href="/contact"
          >
            ارتباط با لینگوویز
          </Link>
        </div>
      )}
      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        params={new URLSearchParams(q ? { q } : {})}
      />
    </div>
  );
}
