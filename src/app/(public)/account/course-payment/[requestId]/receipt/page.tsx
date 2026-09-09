import { notFound } from "next/navigation";

import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { formatRial } from "@/features/catalog/domain/money";
import { getOwnedPaymentOrderByApproval } from "@/features/payments/application/orders";

export const dynamic = "force-dynamic";
export default async function PaymentReceiptPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const { requestId } = await params;
  const user = await requireAuthenticatedUser(
    `/account/course-payment/${requestId}/receipt`,
  );
  const order = await getOwnedPaymentOrderByApproval(requestId, user.id);
  if (!order) notFound();
  return (
    <div className="account-page">
      <section className="account-panel">
        <p className="account-eyebrow">رسید پرداخت</p>
        <h1>
          {order.status === "PAID"
            ? "پرداخت با موفقیت انجام شد"
            : "پرداخت تکمیل نشده است"}
        </h1>
        <dl>
          <dt>وضعیت پرداخت</dt>
          <dd>{order.status === "PAID" ? "پرداخت شده" : "پرداخت نشده"}</dd>
          <dt>نام دوره</dt>
          <dd>{order.course.title}</dd>
          <dt>مبلغ اولیه</dt>
          <dd>{formatRial(order.originalAmountRial)}</dd>
          <dt>تخفیف</dt>
          <dd>{formatRial(order.discountAmountRial)}</dd>
          <dt>مبلغ پرداخت‌شده</dt>
          <dd>
            {order.status === "PAID"
              ? formatRial(order.payableAmountRial)
              : "—"}
          </dd>
          <dt>شماره پیگیری</dt>
          <dd>
            <bdi dir="ltr">
              {order.attempts[0]?.refNum ??
                (order.paymentSource === "FREE_DISCOUNT"
                  ? "پرداخت رایگان"
                  : "—")}
            </bdi>
          </dd>
          <dt>تاریخ پرداخت</dt>
          <dd>{order.paidAt?.toLocaleString("fa-IR") ?? "—"}</dd>
        </dl>
        {order.status !== "PAID" ? (
          <a
            className="ui-button ui-button--primary"
            href={`/account/course-payment/${requestId}`}
          >
            بازگشت و تلاش دوباره
          </a>
        ) : null}
      </section>
    </div>
  );
}
