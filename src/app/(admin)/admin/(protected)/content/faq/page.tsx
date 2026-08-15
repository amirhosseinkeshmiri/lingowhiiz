import Link from "next/link";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  adminContentFilterSchema,
  parseContentSearchParams,
} from "@/features/content/domain/filters";
import { publicationStatusLabels } from "@/features/content/domain/presentation";
import { getAdminFaqItems } from "@/features/content/infrastructure/queries";
import { AdminContentFilters } from "@/features/content/presentation/admin-filters";
import { ContentAdminPagination } from "@/features/content/presentation/admin-pagination";

export default async function AdminFaqPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminRoutePermission("content.view");
  const raw = await searchParams;
  const parsed = parseContentSearchParams(raw);
  const filters = adminContentFilterSchema.parse(parsed);
  const result = await getAdminFaqItems(filters);
  const params = new URLSearchParams(parsed as Record<string, string>);
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">مدیریت محتوا</p>
          <h1>پرسش‌های متداول</h1>
          <p>ترتیب عددی و شناسه، نمایش عمومی پایدار را تعیین می‌کنند.</p>
        </div>
        {actor.permissions.has("content.edit") ? (
          <Link
            className="ui-button ui-button--secondary ui-button--medium"
            href="/admin/content/faq/new"
          >
            پرسش جدید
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
                <h2>{item.question}</h2>
                <small>ترتیب {item.sortOrder.toLocaleString("fa-IR")}</small>
              </div>
              {actor.permissions.has("content.edit") ? (
                <Link href={`/admin/content/faq/${item.id}/edit`}>
                  ویرایش پرسش
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h2>پرسشی یافت نشد</h2>
          <p>هنوز پاسخ رسمی ثبت نشده است.</p>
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
