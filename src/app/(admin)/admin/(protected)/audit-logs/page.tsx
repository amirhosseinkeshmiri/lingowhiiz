import Link from "next/link";
import { getAuditPage } from "@/features/authorization/application/admin-queries";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdminRoutePermission("audit_logs.view");
  const { page: raw } = await searchParams;
  const result = await getAuditPage(Number(raw ?? 1));
  return (
    <>
      <header className="admin-page-heading">
        <p>گزارش امن و محدود</p>
        <h1>گزارش فعالیت‌ها</h1>
        <p>فراداده حساس و محتوای خام نمایش داده نمی‌شود.</p>
      </header>
      <section className="admin-panel">
        {result.items.length ? (
          <div className="admin-audit-list">
            {result.items.map((item) => (
              <article key={item.id}>
                <h2>{item.action}</h2>
                <dl>
                  <div>
                    <dt>نوع موجودیت</dt>
                    <dd>{item.entityType}</dd>
                  </div>
                  <div>
                    <dt>زمان</dt>
                    <dd>
                      <time dateTime={item.createdAt.toISOString()}>
                        {new Intl.DateTimeFormat("fa-IR", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(item.createdAt)}
                      </time>
                    </dd>
                  </div>
                  {item.requestId ? (
                    <div>
                      <dt>شناسه درخواست</dt>
                      <dd>
                        <bdi dir="ltr">{item.requestId}</bdi>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </article>
            ))}
          </div>
        ) : (
          <p>گزارشی برای نمایش وجود ندارد.</p>
        )}
        <nav className="admin-pagination" aria-label="صفحه‌بندی گزارش">
          <Link
            aria-disabled={result.page <= 1}
            tabIndex={result.page <= 1 ? -1 : undefined}
            href={`/admin/audit-logs?page=${Math.max(1, result.page - 1)}`}
          >
            صفحه قبل
          </Link>
          <span>
            صفحه {result.page} از {result.pageCount}
          </span>
          <Link
            aria-disabled={result.page >= result.pageCount}
            tabIndex={result.page >= result.pageCount ? -1 : undefined}
            href={`/admin/audit-logs?page=${Math.min(result.pageCount, result.page + 1)}`}
          >
            صفحه بعد
          </Link>
        </nav>
      </section>
    </>
  );
}
