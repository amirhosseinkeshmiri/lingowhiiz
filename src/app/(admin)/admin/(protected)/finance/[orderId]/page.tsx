import Link from "next/link";
import { notFound } from "next/navigation";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import {
  attemptStatusLabels,
  formatFinanceDate,
  formatRialValue,
} from "@/features/payments/domain/finance-presentation";
import { getFinanceOrderDetail } from "@/features/payments/infrastructure/finance-queries";

export default async function FinanceOrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  await requireAdminRoutePermission("placement_requests.view");
  const { orderId } = await params;
  const order = await getFinanceOrderDetail(orderId);
  if (!order) notFound();
  const profile = order.user.profile;
  return (
    <section className="admin-page finance-detail">
      <header className="admin-page-heading">
        <p className="admin-eyebrow">گزارش مالی</p>
        <h1>جزئیات تراکنش</h1>
        <p>
          نمایش خواندنی سوابق ثبت‌شده؛ هیچ عملیات پرداختی از این صفحه انجام
          نمی‌شود.
        </p>
      </header>
      <Link href="/admin/finance">بازگشت به گزارش مالی</Link>
      <section className="admin-panel" aria-labelledby="transaction-summary">
        <h2 id="transaction-summary">خلاصه تراکنش</h2>
        <dl className="finance-detail-grid">
          <div>
            <dt>نام کاربر</dt>
            <dd>{getUserDisplayName(profile)}</dd>
          </div>
          <div>
            <dt>شماره موبایل</dt>
            <dd>
              <bdi dir="ltr">
                {formatPhoneForAuthorizedAdmin(order.user.phoneNumber)}
              </bdi>
            </dd>
          </div>
          <div>
            <dt>دوره نهایی</dt>
            <dd>{order.course.title}</dd>
          </div>
          <div>
            <dt>زبان</dt>
            <dd>{order.course.courseLanguage?.title ?? "ثبت نشده"}</dd>
          </div>
          <div>
            <dt>دسته‌بندی</dt>
            <dd>{order.course.category.title}</dd>
          </div>
          <div>
            <dt>مبلغ اولیه</dt>
            <dd>
              <bdi dir="ltr">{formatRialValue(order.originalAmountRial)}</bdi>
            </dd>
          </div>
          <div>
            <dt>تخفیف</dt>
            <dd>
              <bdi dir="ltr">{formatRialValue(order.discountAmountRial)}</bdi>
            </dd>
          </div>
          <div>
            <dt>مبلغ پرداختی</dt>
            <dd>
              <bdi dir="ltr">{formatRialValue(order.payableAmountRial)}</bdi>
            </dd>
          </div>
          <div>
            <dt>نوع پرداخت</dt>
            <dd>
              {order.paymentSource === "FREE_DISCOUNT"
                ? "رایگان با تخفیف"
                : "پرداخت آنلاین"}
            </dd>
          </div>
          <div>
            <dt>کد تخفیف</dt>
            <dd>
              <bdi dir="ltr">{order.discountCodeSnapshot ?? "—"}</bdi>
            </dd>
          </div>
          <div>
            <dt>وضعیت سفارش</dt>
            <dd>تکمیل‌شده</dd>
          </div>
          <div>
            <dt>تاریخ پرداخت</dt>
            <dd>{formatFinanceDate(order.paidAt)}</dd>
          </div>
        </dl>
      </section>
      <section className="admin-panel" aria-labelledby="attempt-history">
        <h2 id="attempt-history">سوابق تلاش‌های پرداخت</h2>
        {order.attempts.length ? (
          <ol className="finance-attempts">
            {order.attempts.map((attempt) => (
              <li key={attempt.id}>
                <div>
                  <strong>{attemptStatusLabels[attempt.status]}</strong>
                  <time>
                    {formatFinanceDate(
                      attempt.verifiedAt ??
                        attempt.failedAt ??
                        attempt.createdAt,
                    )}
                  </time>
                </div>
                <dl>
                  <div>
                    <dt>ResNum</dt>
                    <dd>
                      <bdi dir="ltr">{attempt.resNum}</bdi>
                    </dd>
                  </div>
                  <div>
                    <dt>RefNum</dt>
                    <dd>
                      <bdi dir="ltr">{attempt.refNum ?? "—"}</bdi>
                    </dd>
                  </div>
                  {attempt.failureCategory ? (
                    <div>
                      <dt>دسته خطا</dt>
                      <dd>{attempt.failureCategory}</dd>
                    </div>
                  ) : null}
                </dl>
              </li>
            ))}
          </ol>
        ) : (
          <p>این سفارش رایگان است و تلاش درگاه ندارد.</p>
        )}
      </section>
    </section>
  );
}
