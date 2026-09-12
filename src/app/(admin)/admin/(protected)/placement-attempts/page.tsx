import Link from "next/link";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { parseSearchParams } from "@/features/catalog/domain/filters";
import { Pagination } from "@/features/catalog/presentation/pagination";
import { placementAttemptFilterSchema } from "@/features/placement/domain/validation";
import {
  getPlacementAttemptFilterOptions,
  getPlacementAttempts,
} from "@/features/placement/infrastructure/queries";

export default async function PlacementAttemptsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminRoutePermission("placement_attempts.view");
  const raw = parseSearchParams(await searchParams);
  const filters = placementAttemptFilterSchema.parse(raw);
  const [result, tests] = await Promise.all([
    getPlacementAttempts(filters),
    getPlacementAttemptFilterOptions(),
  ]);
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">داده آموزشی خصوصی</p>
          <h1>تلاش‌ها و نتایج تعیین سطح</h1>
          <p>فهرست عملیاتی تماس، مصاحبه، تصمیم نهایی دوره و وضعیت پرداخت.</p>
        </div>
      </header>
      <form className="catalog-filters placement-attempt-filters">
        <label>
          شناسه یا تلفن
          <input
            className="ui-input"
            name="q"
            dir="ltr"
            defaultValue={filters.q}
          />
        </label>
        <label>
          آزمون
          <select
            className="ui-select"
            name="testId"
            defaultValue={filters.testId}
          >
            <option value="">همه</option>
            {tests.map((test) => (
              <option key={test.id} value={test.id}>
                {test.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          نسخه
          <input
            className="ui-input"
            name="version"
            type="number"
            min={1}
            defaultValue={filters.version}
          />
        </label>
        <label>
          وضعیت تلاش
          <select
            className="ui-select"
            name="status"
            defaultValue={filters.status}
          >
            <option value="">همه</option>
            {[
              "STARTED",
              "IN_PROGRESS",
              "SUBMITTED",
              "REVIEW_PENDING",
              "COMPLETED",
              "EXPIRED",
              "ABANDONED",
            ].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          وضعیت بررسی
          <select
            className="ui-select"
            name="reviewStatus"
            defaultValue={filters.reviewStatus}
          >
            <option value="">همه</option>
            {[
              "NOT_REQUIRED",
              "PENDING",
              "IN_REVIEW",
              "REVIEWED",
              "FOLLOW_UP_REQUIRED",
            ].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          کلید سطح
          <input
            className="ui-input"
            name="level"
            dir="ltr"
            defaultValue={filters.level}
          />
        </label>
        <label>
          از تاریخ
          <input
            className="ui-input"
            name="dateFrom"
            type="date"
            defaultValue={filters.dateFrom}
          />
        </label>
        <label>
          تا تاریخ
          <input
            className="ui-input"
            name="dateTo"
            type="date"
            defaultValue={filters.dateTo}
          />
        </label>
        <label>
          مرتب‌سازی
          <select className="ui-select" name="sort" defaultValue={filters.sort}>
            <option value="newest">جدیدترین</option>
            <option value="oldest">قدیمی‌ترین</option>
            <option value="score_high">بیشترین امتیاز</option>
          </select>
        </label>
        <button className="ui-button ui-button--primary ui-button--small">
          اعمال
        </button>
      </form>
      {result.items.length ? (
        <div className="catalog-admin-list">
          {result.items.map((attempt) => (
            <article key={attempt.id}>
              <div>
                <span className="catalog-status">{attempt.status}</span>
                <h2>{attempt.learnerName}</h2>
                <p>
                  <a dir="ltr" href={`tel:${attempt.phoneNumber}`}>
                    {attempt.displayPhone}
                  </a>
                </p>
                <p>
                  نسخه {attempt.testVersion.versionNumber} ·{" "}
                  {attempt.score ?? "—"} از {attempt.maximumScore ?? "—"} ·{" "}
                  {attempt.calculatedLevelTitle ?? "بدون نتیجه"}
                </p>
                <p>
                  پیشنهاد آزمون:{" "}
                  {attempt.result?.suggestedCourse?.title ?? "ثبت نشده"}
                </p>
                <p>
                  دوره نهایی:{" "}
                  {attempt.approvalRequest?.approvedCourse?.title ??
                    "هنوز تعیین نشده"}
                </p>
                <p>
                  مصاحبه/تأیید:{" "}
                  {attempt.approvalRequest?.status === "APPROVED"
                    ? "تأیید شده"
                    : "در انتظار مصاحبه"}{" "}
                  · پرداخت:{" "}
                  {attempt.approvalRequest?.paymentOrder?.status === "PAID"
                    ? "پرداخت شده"
                    : attempt.approvalRequest?.status === "APPROVED"
                      ? "در انتظار پرداخت"
                      : "فعال نشده"}
                </p>
                <small>
                  {attempt.reviewStatus} ·{" "}
                  {attempt.startedAt.toLocaleString("fa-IR")}
                </small>
              </div>
              <Link href={`/admin/placement-attempts/${attempt.id}`}>
                بررسی تلاش
              </Link>
              {attempt.approvalRequest &&
              actor.permissions.has("placement_requests.view") ? (
                <Link
                  href={`/admin/placement-requests/${attempt.approvalRequest.id}`}
                >
                  بررسی و تعیین دوره
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h2>هنوز تلاشی ثبت نشده است</h2>
          <p>
            پس از شروع یک آزمون منتشرشده، تلاش‌های مجاز در این فهرست دیده
            می‌شوند.
          </p>
        </div>
      )}
      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        params={new URLSearchParams(raw as Record<string, string>)}
      />
    </section>
  );
}
