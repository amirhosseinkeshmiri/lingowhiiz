import Link from "next/link";

export function Pagination({
  page,
  pageCount,
  params,
}: {
  page: number;
  pageCount: number;
  params: URLSearchParams;
}) {
  if (pageCount <= 1) return null;
  const href = (next: number) => {
    const value = new URLSearchParams(params);
    value.set("page", String(next));
    return `?${value.toString()}`;
  };
  return (
    <nav className="catalog-pagination" aria-label="صفحه‌بندی">
      <Link
        aria-disabled={page <= 1}
        tabIndex={page <= 1 ? -1 : undefined}
        href={href(Math.max(1, page - 1))}
      >
        صفحه قبل
      </Link>
      <span>
        صفحه {page} از {pageCount}
      </span>
      <Link
        aria-disabled={page >= pageCount}
        tabIndex={page >= pageCount ? -1 : undefined}
        href={href(Math.min(pageCount, page + 1))}
      >
        صفحه بعد
      </Link>
    </nav>
  );
}
