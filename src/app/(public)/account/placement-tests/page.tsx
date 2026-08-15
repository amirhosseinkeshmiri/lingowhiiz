import type { Metadata } from "next";
import Link from "next/link";

import { Badge, EmptyState } from "@/components/ui";
import {
  boundedPage,
  formatAccountDate,
  isResumableAttempt,
  placementReviewLabels,
  placementStatusLabels,
} from "@/features/account/domain/presentation";
import { AccountPagination } from "@/features/account/presentation/account-pagination";
import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { getLearnerPlacementHistory } from "@/features/placement/infrastructure/learner-queries";

export const metadata: Metadata = { title: "آزمون‌های تعیین سطح" };

export default async function PlacementHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await requireAuthenticatedUser("/account/placement-tests");
  const page = boundedPage((await searchParams).page);
  const history = await getLearnerPlacementHistory(user.id, page);
  return (
    <div className="account-page">
      <header className="account-page__header">
        <p className="account-eyebrow">سابقه شخصی</p>
        <h1>آزمون‌های تعیین سطح</h1>
        <p>
          آزمون‌های آغازشده و نتیجه‌های ثبت‌شده فقط برای شما نمایش داده می‌شوند.
        </p>
      </header>
      {history.items.length ? (
        <ol className="account-history-list">
          {history.items.map((item) => {
            const resumable = isResumableAttempt(item);
            const effectiveStatus =
              !resumable &&
              (item.status === "STARTED" || item.status === "IN_PROGRESS")
                ? "EXPIRED"
                : item.status;
            return (
              <li key={item.id}>
                <div className="account-history-list__main">
                  <div className="account-summary__row">
                    <h2>{item.test.title}</h2>
                    <Badge>{placementStatusLabels[effectiveStatus]}</Badge>
                  </div>
                  <dl className="account-facts">
                    <div>
                      <dt>تاریخ آغاز</dt>
                      <dd>{formatAccountDate(item.startedAt)}</dd>
                    </div>
                    {item.completedAt ? (
                      <div>
                        <dt>تاریخ تکمیل</dt>
                        <dd>{formatAccountDate(item.completedAt)}</dd>
                      </div>
                    ) : null}
                    {item.calculatedLevelTitle ? (
                      <div>
                        <dt>سطح نتیجه</dt>
                        <dd>
                          <bdi dir="auto">{item.calculatedLevelTitle}</bdi>
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                  {placementReviewLabels[item.reviewStatus] ? (
                    <p className="account-supporting-text">
                      {placementReviewLabels[item.reviewStatus]}
                    </p>
                  ) : null}
                </div>
                <div className="account-history-list__action">
                  {resumable ? (
                    <Link
                      className="ui-button ui-button--primary ui-button--medium"
                      href={`/placement-test/attempts/${item.id}`}
                    >
                      ادامه آزمون
                    </Link>
                  ) : item.score !== null ? (
                    <Link
                      className="ui-button ui-button--outline ui-button--medium"
                      href={`/placement-test/results/${item.id}`}
                    >
                      مشاهده نتیجه
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState
          title="هنوز آزمونی ثبت نشده است"
          description="فهرست آزمون‌های منتشرشده را ببینید و در صورت آمادگی آزمون را آغاز کنید."
          action={<Link href="/placement-test">مشاهده آزمون‌های موجود</Link>}
        />
      )}
      <AccountPagination page={history.page} pageCount={history.pageCount} />
    </div>
  );
}
