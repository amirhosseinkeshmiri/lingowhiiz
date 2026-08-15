import Link from "next/link";

export function ContentAdminPagination({
  page,
  pageCount,
  params,
}: {
  page: number;
  pageCount: number;
  params: URLSearchParams;
}) {
  const href = (target: number) => {
    const next = new URLSearchParams(params);
    next.set("page", String(target));
    return `?${next}`;
  };
  if (pageCount <= 1) return null;
  return (
    <nav className="catalog-pagination" aria-label="صفحه‌بندی محتوا">
      <Link
        href={href(page - 1)}
        aria-disabled={page <= 1}
        tabIndex={page <= 1 ? -1 : undefined}
      >
        صفحه قبل
      </Link>
      <span>
        صفحه {page.toLocaleString("fa-IR")} از{" "}
        {pageCount.toLocaleString("fa-IR")}
      </span>
      <Link
        href={href(page + 1)}
        aria-disabled={page >= pageCount}
        tabIndex={page >= pageCount ? -1 : undefined}
      >
        صفحه بعد
      </Link>
    </nav>
  );
}
