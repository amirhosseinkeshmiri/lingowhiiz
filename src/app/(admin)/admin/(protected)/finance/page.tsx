import Link from "next/link";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { Pagination } from "@/features/catalog/presentation/pagination";
import {
  financeSearchParams,
  parseFinanceFilters,
} from "@/features/payments/domain/finance-filters";
import {
  formatFinanceDate,
  formatRialValue,
} from "@/features/payments/domain/finance-presentation";
import {
  getFinanceFilterOptions,
  getFinanceReport,
} from "@/features/payments/infrastructure/finance-queries";

function presetRange(days: number) {
  const to = new Date(Date.now() + 3.5 * 60 * 60 * 1000);
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - (days - 1));
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function monthRange(offset: number) {
  const current = new Date(Date.now() + 3.5 * 60 * 60 * 1000);
  const year = current.getUTCFullYear();
  const month = current.getUTCMonth() + offset;
  const from = new Date(Date.UTC(year, month, 1));
  const to = new Date(Date.UTC(year, month + 1, 0));
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

export default async function FinancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminRoutePermission("placement_requests.view");
  const filters = parseFinanceFilters(await searchParams);
  const [report, options] = await Promise.all([
    getFinanceReport(filters),
    getFinanceFilterOptions(),
  ]);
  const params = financeSearchParams(filters, false);
  const exportParams = financeSearchParams(filters, false);
  const presets = [
    ["امروز", presetRange(1)],
    ["۷ روز اخیر", presetRange(7)],
    ["۳۰ روز اخیر", presetRange(30)],
    ["این ماه", monthRange(0)],
    ["ماه قبل", monthRange(-1)],
  ] as const;

  return (
    <section className="admin-page finance-page">
      <header className="admin-page-heading finance-heading">
        <div>
          <p className="admin-eyebrow">گزارش‌های مدیریتی</p>
          <h1>گزارش مالی</h1>
          <p>
            گزارش پرداخت‌های کاربران، مبالغ دریافتی، تخفیف‌ها و جزئیات
            تراکنش‌های ثبت‌شده.
          </p>
        </div>
        <a
          className="ui-button ui-button--primary"
          href={`/admin/finance/export.xlsx?${exportParams}`}
        >
          خروجی اکسل
        </a>
      </header>

      <nav className="finance-presets" aria-label="بازه‌های زمانی آماده">
        {presets.map(([label, range]) => (
          <Link key={label} href={`?${new URLSearchParams(range)}`}>
            {label}
          </Link>
        ))}
      </nav>

      <form className="catalog-filters finance-filters">
        <label>
          جست‌وجو
          <input
            className="ui-input"
            name="q"
            defaultValue={filters.q}
            placeholder="نام، موبایل، دوره یا شماره مرجع"
          />
        </label>
        <label>
          از تاریخ
          <input
            className="ui-input"
            type="date"
            name="from"
            defaultValue={filters.from}
          />
        </label>
        <label>
          تا تاریخ
          <input
            className="ui-input"
            type="date"
            name="to"
            defaultValue={filters.to}
          />
        </label>
        <label>
          دوره
          <select
            className="ui-select"
            name="course"
            defaultValue={filters.course ?? ""}
          >
            <option value="">همه دوره‌ها</option>
            {options.courses.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          زبان
          <select
            className="ui-select"
            name="language"
            defaultValue={filters.language ?? ""}
          >
            <option value="">همه زبان‌ها</option>
            {options.languages.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          دسته‌بندی
          <select
            className="ui-select"
            name="category"
            defaultValue={filters.category ?? ""}
          >
            <option value="">همه دسته‌ها</option>
            {options.categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          نوع پرداخت
          <select className="ui-select" name="type" defaultValue={filters.type}>
            <option value="ALL">همه</option>
            <option value="CASH">پرداخت آنلاین</option>
            <option value="FREE">تخفیف ۱۰۰٪</option>
          </select>
        </label>
        <div className="finance-filter-actions">
          <button className="ui-button ui-button--primary ui-button--small">
            اعمال فیلتر
          </button>
          <Link
            className="ui-button ui-button--secondary ui-button--small"
            href="/admin/finance"
          >
            پاک کردن
          </Link>
        </div>
      </form>

      <p className="finance-active-range">
        بازه فعال: <bdi dir="ltr">{filters.from}</bdi> تا{" "}
        <bdi dir="ltr">{filters.to}</bdi>
      </p>
      <section
        className="admin-metrics finance-metrics"
        aria-label="خلاصه مالی فیلترشده"
      >
        <article className="admin-metric">
          <span>مجموع مبلغ دوره‌ها</span>
          <strong>{formatRialValue(report.summary.gross)}</strong>
        </article>
        <article className="admin-metric">
          <span>مجموع تخفیف</span>
          <strong>{formatRialValue(report.summary.discount)}</strong>
        </article>
        <article className="admin-metric">
          <span>مبلغ خالص پرداخت‌شده</span>
          <strong>{formatRialValue(report.summary.net)}</strong>
          <small>
            از {report.summary.cashCount.toLocaleString("fa-IR")} پرداخت موفق
          </small>
        </article>
        <article className="admin-metric">
          <span>ثبت‌نام با تخفیف ۱۰۰٪</span>
          <strong>{report.summary.freeCount.toLocaleString("fa-IR")}</strong>
          <small>درآمد نقدی این موارد صفر است.</small>
        </article>
      </section>

      {report.items.length ? (
        <>
          <div className="finance-table-wrap">
            <table className="finance-table">
              <caption>تراکنش‌های تکمیل‌شده در بازه انتخاب‌شده</caption>
              <thead>
                <tr>
                  <th>تاریخ پرداخت</th>
                  <th>کاربر</th>
                  <th>دوره</th>
                  <th>مبلغ دوره</th>
                  <th>تخفیف</th>
                  <th>مبلغ پرداختی</th>
                  <th>وضعیت</th>
                  <th>شماره مرجع</th>
                  <th>
                    <span className="sr-only">عملیات</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.items.map((item) => {
                  const verified = item.attempts[0];
                  return (
                    <tr key={item.id}>
                      <td>{formatFinanceDate(item.paidAt)}</td>
                      <td>
                        <strong>{getUserDisplayName(item.user.profile)}</strong>
                        <small>
                          <bdi dir="ltr">
                            {formatPhoneForAuthorizedAdmin(
                              item.user.phoneNumber,
                            )}
                          </bdi>
                        </small>
                      </td>
                      <td>
                        <strong>{item.course.title}</strong>
                        <small>
                          {item.course.courseLanguage?.title ?? "زبان ثبت نشده"}{" "}
                          · {item.course.category.title}
                        </small>
                      </td>
                      <td>
                        <bdi dir="ltr">
                          {formatRialValue(item.originalAmountRial)}
                        </bdi>
                      </td>
                      <td>
                        {item.discountAmountRial ? (
                          <bdi dir="ltr">
                            {formatRialValue(item.discountAmountRial)}
                          </bdi>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <bdi dir="ltr">
                          {formatRialValue(item.payableAmountRial)}
                        </bdi>
                      </td>
                      <td>
                        <span className="finance-status">
                          {item.paymentSource === "FREE_DISCOUNT"
                            ? "رایگان با تخفیف"
                            : "پرداخت موفق"}
                        </span>
                      </td>
                      <td>
                        <bdi dir="ltr">
                          {verified?.refNum ??
                            (item.paymentSource === "FREE_DISCOUNT"
                              ? "تخفیف ۱۰۰٪"
                              : "—")}
                        </bdi>
                      </td>
                      <td>
                        <Link href={`/admin/finance/${item.id}`}>جزئیات</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="finance-mobile-list">
            {report.items.map((item) => (
              <article key={item.id} className="admin-panel">
                <div className="finance-mobile-title">
                  <h2>{item.course.title}</h2>
                  <span className="finance-status">
                    {item.paymentSource === "FREE_DISCOUNT"
                      ? "رایگان با تخفیف"
                      : "پرداخت موفق"}
                  </span>
                </div>
                <p>
                  {getUserDisplayName(item.user.profile)} ·{" "}
                  <bdi dir="ltr">
                    {formatPhoneForAuthorizedAdmin(item.user.phoneNumber)}
                  </bdi>
                </p>
                <dl>
                  <div>
                    <dt>تاریخ</dt>
                    <dd>{formatFinanceDate(item.paidAt)}</dd>
                  </div>
                  <div>
                    <dt>مبلغ پرداختی</dt>
                    <dd>
                      <bdi dir="ltr">
                        {formatRialValue(item.payableAmountRial)}
                      </bdi>
                    </dd>
                  </div>
                </dl>
                <Link href={`/admin/finance/${item.id}`}>مشاهده جزئیات</Link>
              </article>
            ))}
          </div>
          <Pagination
            page={report.page}
            pageCount={report.pageCount}
            params={params}
          />
        </>
      ) : (
        <div className="catalog-empty admin-panel">
          <h2>در بازه انتخاب‌شده پرداختی ثبت نشده است.</h2>
          <p>فیلترها یا بازه زمانی را تغییر دهید.</p>
        </div>
      )}
    </section>
  );
}
