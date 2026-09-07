import Link from "next/link";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  courseFilterSchema,
  parseSearchParams,
} from "@/features/catalog/domain/filters";
import {
  getAdminCourses,
  getCourseEditorOptions,
} from "@/features/catalog/infrastructure/queries";
import { Pagination } from "@/features/catalog/presentation/pagination";

export default async function AdminCoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireAdminRoutePermission("courses.view");
  const raw = await searchParams;
  const filters = courseFilterSchema.parse(parseSearchParams(raw));
  const [{ items, page, pageCount }, { categories }] = await Promise.all([
    getAdminCourses(filters),
    getCourseEditorOptions(),
  ]);
  const params = new URLSearchParams(
    parseSearchParams(raw) as Record<string, string>,
  );
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">مدیریت کاتالوگ</p>
          <h1>دوره‌ها</h1>
          <p>پیش‌نویس، انتشار و آرشیو دوره‌ها از این بخش کنترل می‌شود.</p>
        </div>
        {context.permissions.has("courses.create") ? (
          <Link
            className="ui-button ui-button--secondary ui-button--medium"
            href="/admin/courses/new"
          >
            دوره جدید
          </Link>
        ) : null}
      </header>
      <form className="catalog-filters">
        <label>
          جست‌وجو
          <input className="ui-input" name="q" defaultValue={filters.q} />
        </label>
        <label>
          وضعیت
          <select
            className="ui-select"
            name="status"
            defaultValue={filters.status}
          >
            <option value="ALL">همه</option>
            <option value="DRAFT">پیش‌نویس</option>
            <option value="PUBLISHED">منتشرشده</option>
            <option value="ARCHIVED">آرشیو</option>
          </select>
        </label>
        <label>
          دسته
          <select
            className="ui-select"
            name="category"
            defaultValue={filters.category}
          >
            <option value="">همه</option>
            {categories.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          شیوه
          <select className="ui-select" name="mode" defaultValue={filters.mode}>
            <option value="">همه</option>
            <option value="ONLINE">آنلاین</option>
            <option value="IN_PERSON">حضوری</option>
            <option value="PRIVATE">خصوصی</option>
            <option value="HYBRID">ترکیبی</option>
          </select>
        </label>
        <button className="ui-button ui-button--primary ui-button--small">
          اعمال فیلتر
        </button>
      </form>
      {items.length ? (
        <div className="catalog-admin-list">
          {items.map((course) => (
            <article key={course.id}>
              <div>
                <span
                  className={`catalog-status is-${course.status.toLowerCase()}`}
                >
                  {course.status}
                </span>
                <h2>{course.title}</h2>
                <p>
                  {course.courseLanguage?.title ?? "زبان تعیین نشده"} ·{" "}
                  {course.category.title} ·{" "}
                  {course.modes.map(({ mode }) => mode).join("، ") ||
                    "بدون شیوه"}
                </p>
                <small>
                  {course._count.instructors} مدرس · {course._count.schedules}{" "}
                  برنامه
                </small>
              </div>
              {context.permissions.has("courses.edit") ? (
                <Link href={`/admin/courses/${course.id}/edit`}>
                  ویرایش دوره
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h2>دوره‌ای یافت نشد</h2>
          <p>فیلترها را تغییر دهید یا یک پیش‌نویس جدید بسازید.</p>
        </div>
      )}
      <Pagination page={page} pageCount={pageCount} params={params} />
    </section>
  );
}
