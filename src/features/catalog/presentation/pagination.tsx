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
      {page <= 1 ? (
        <span className="pagination-disabled">صفحه قبل</span>
      ) : (
        <Link href={href(page - 1)}>صفحه قبل</Link>
      )}
      <span aria-current="page">
        صفحه {page} از {pageCount}
      </span>
      {page >= pageCount ? (
        <span className="pagination-disabled">صفحه بعد</span>
      ) : (
        <Link href={href(page + 1)}>صفحه بعد</Link>
      )}
    </nav>
  );
}
