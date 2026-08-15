import Link from "next/link";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  adminContentFilterSchema,
  parseContentSearchParams,
} from "@/features/content/domain/filters";
import { publicationStatusLabels } from "@/features/content/domain/presentation";
import { getAdminBlogPosts } from "@/features/content/infrastructure/queries";
import { AdminContentFilters } from "@/features/content/presentation/admin-filters";
import { ContentAdminPagination } from "@/features/content/presentation/admin-pagination";

export default async function AdminBlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminRoutePermission("content.view");
  const raw = await searchParams;
  const parsed = parseContentSearchParams(raw);
  const filters = adminContentFilterSchema.parse(parsed);
  const result = await getAdminBlogPosts(filters);
  const params = new URLSearchParams(parsed as Record<string, string>);
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">مدیریت محتوا</p>
          <h1>مقاله‌ها</h1>
          <p>
            پیش‌نویس‌ها عمومی نیستند و فهرست به‌صورت صفحه‌بندی‌شده نمایش داده
            می‌شود.
          </p>
        </div>
        {actor.permissions.has("content.edit") ? (
          <Link
            className="ui-button ui-button--secondary ui-button--medium"
            href="/admin/content/blog/new"
          >
            مقاله جدید
          </Link>
        ) : null}
      </header>
      <AdminContentFilters filters={filters} />
      {result.items.length ? (
        <div className="catalog-admin-list">
          {result.items.map((post) => (
            <article key={post.id}>
              <div>
                <span
                  className={`catalog-status is-${post.status.toLowerCase()}`}
                >
                  {publicationStatusLabels[post.status]}
                </span>
                <h2>{post.title}</h2>
                <p dir="ltr">/{post.slug}</p>
                <small>{post.category ?? "بدون دسته"}</small>
              </div>
              {actor.permissions.has("content.edit") ? (
                <Link href={`/admin/content/blog/${post.id}/edit`}>
                  ویرایش مقاله
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h2>مقاله‌ای یافت نشد</h2>
          <p>فیلترها را تغییر دهید یا یک پیش‌نویس واقعی بسازید.</p>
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
