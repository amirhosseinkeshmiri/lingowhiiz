import Link from "next/link";

export function AccountPagination({
  page,
  pageCount,
}: {
  page: number;
  pageCount: number;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav className="account-pagination" aria-label="صفحه‌بندی سوابق">
      <Link
        aria-disabled={page <= 1}
        tabIndex={page <= 1 ? -1 : undefined}
        href={`?page=${Math.max(1, page - 1)}`}
      >
        صفحه قبل
      </Link>
      <span aria-live="polite">
        صفحه {page.toLocaleString("fa-IR")} از{" "}
        {pageCount.toLocaleString("fa-IR")}
      </span>
      <Link
        aria-disabled={page >= pageCount}
        tabIndex={page >= pageCount ? -1 : undefined}
        href={`?page=${Math.min(pageCount, page + 1)}`}
      >
        صفحه بعد
      </Link>
    </nav>
  );
}
