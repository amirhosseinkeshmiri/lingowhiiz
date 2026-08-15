import Link from "next/link";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  adminContentFilterSchema,
  parseContentSearchParams,
} from "@/features/content/domain/filters";
import { publicationStatusLabels } from "@/features/content/domain/presentation";
import { getAdminTestimonials } from "@/features/content/infrastructure/queries";
import { AdminContentFilters } from "@/features/content/presentation/admin-filters";
import { ContentAdminPagination } from "@/features/content/presentation/admin-pagination";
export default async function AdminTestimonialsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminRoutePermission("content.view");
  const raw = await searchParams;
  const parsed = parseContentSearchParams(raw);
  const filters = adminContentFilterSchema.parse(parsed);
  const result = await getAdminTestimonials(filters);
  const params = new URLSearchParams(parsed as Record<string, string>);
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">مدیریت محتوا</p>
          <h1>نظرها</h1>
          <p>
            پیش از انتشار، مجوز صاحب نقل‌قول و صحت انتساب باید خارج از سامانه
            بررسی شود.
          </p>
        </div>
        {actor.permissions.has("content.edit") ? (
          <Link
            className="ui-button ui-button--secondary ui-button--medium"
            href="/admin/content/testimonials/new"
          >
            نظر جدید
          </Link>
        ) : null}
      </header>
      <AdminContentFilters filters={filters} />
      {result.items.length ? (
        <div className="catalog-admin-list">
          {result.items.map((item) => (
            <article key={item.id}>
              <div>
                <span
                  className={`catalog-status is-${item.status.toLowerCase()}`}
                >
                  {publicationStatusLabels[item.status]}
                </span>
                <h2>{item.displayName || "بدون نام نمایشی"}</h2>
                <p>{item.quote}</p>
                <small>ترتیب {item.sortOrder.toLocaleString("fa-IR")}</small>
              </div>
              {actor.permissions.has("content.edit") ? (
                <Link href={`/admin/content/testimonials/${item.id}/edit`}>
                  ویرایش نظر
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h2>نظری ثبت نشده است</h2>
          <p>
            هیچ تأییدیه یا نقل‌قول ساختگی برای پرکردن این بخش ایجاد نمی‌شود.
          </p>
        </div>
      )}
      <ContentAdminPagination
        page={result.page}
        pageCount={result.pageCount}
        params={params}
      />
    </section>
  );
}
