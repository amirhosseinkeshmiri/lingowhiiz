import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { formatRial } from "@/features/catalog/domain/money";
import { applyLearnerDiscountAction } from "@/features/payments/application/actions";
import { getOwnedPaymentOrderByApproval } from "@/features/payments/application/orders";
import { DiscountApplyForm } from "@/features/payments/presentation/discount-form";
import { PaymentButton } from "@/features/payments/presentation/payment-button";

export const metadata: Metadata = {
  title: "پرداخت دوره",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function CoursePaymentPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const { requestId } = await params;
  const user = await requireAuthenticatedUser(
    `/account/course-payment/${requestId}`,
  );
  const order = await getOwnedPaymentOrderByApproval(requestId, user.id);
  if (!order) notFound();
  return (
    <div className="account-page">
      <section className="account-panel">
        <p className="account-eyebrow">تأیید تعیین سطح انجام شد</p>
        <h1>تکمیل ثبت‌نام</h1>
        <h2>{order.course.title}</h2>
        <dl>
          <dt>قیمت دوره</dt>
          <dd>{formatRial(order.originalAmountRial)}</dd>
          <dt>تخفیف</dt>
          <dd>{formatRial(order.discountAmountRial)}</dd>
          <dt>مبلغ قابل پرداخت</dt>
          <dd>
            <strong>{formatRial(order.payableAmountRial)}</strong>
          </dd>
        </dl>
        {order.status === "PAID" ? (
          <div className="ui-alert ui-alert--success">
            <p>پرداخت با موفقیت انجام شد.</p>
            <a href={`/account/course-payment/${requestId}/receipt`}>
              مشاهده رسید
            </a>
          </div>
        ) : (
          <>
            <DiscountApplyForm
              action={applyLearnerDiscountAction}
              defaultCode={order.discountCodeSnapshot}
              orderId={order.id}
            />
            <PaymentButton orderId={order.id} />
          </>
        )}
      </section>
    </div>
  );
}
