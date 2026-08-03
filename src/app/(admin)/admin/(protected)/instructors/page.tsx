import Link from "next/link";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  instructorFilterSchema,
  parseSearchParams,
} from "@/features/catalog/domain/filters";
import { getAdminInstructors } from "@/features/catalog/infrastructure/queries";
import { Pagination } from "@/features/catalog/presentation/pagination";
export default async function AdminInstructorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireAdminRoutePermission("instructors.view");
  const raw = await searchParams;
  const filters = instructorFilterSchema.parse(parseSearchParams(raw));
  const result = await getAdminInstructors(filters);
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">مدیریت مدرس‌ها</p>
          <h1>مدرس‌ها</h1>
          <p>فقط پروفایل‌های کامل و تأییدشده منتشر می‌شوند.</p>
        </div>
        {context.permissions.has("instructors.create") ? (
          <Link
            href="/admin/instructors/new"
            className="ui-button ui-button--secondary ui-button--medium"
          >
            مدرس جدید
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
        <button className="ui-button ui-button--primary ui-button--small">
          اعمال
        </button>
      </form>
      {result.items.length ? (
        <div className="catalog-admin-list">
          {result.items.map((item) => (
            <article key={item.id}>
              <div>
                <span
                  className={`catalog-status is-${item.status.toLowerCase()}`}
                >
                  {item.status}
                </span>
                <h2>{item.displayName}</h2>
                <p>
                  {item._count.courses} دوره · {item._count.expertise} تخصص
                </p>
              </div>
              {context.permissions.has("instructors.edit") ? (
                <Link href={`/admin/instructors/${item.id}/edit`}>
                  ویرایش پروفایل
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h2>مدرسی ثبت نشده است</h2>
          <p>پروفایل واقعی را به‌صورت پیش‌نویس ایجاد کنید.</p>
        </div>
      )}
      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        params={
          new URLSearchParams(parseSearchParams(raw) as Record<string, string>)
        }
      />
    </section>
  );
}
