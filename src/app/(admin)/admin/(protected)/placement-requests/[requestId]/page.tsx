import { notFound } from "next/navigation";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { formatRial } from "@/features/catalog/domain/money";
import { approvePlacementRequestAction } from "@/features/placement-approval/application/actions";
import { getPlacementApprovalRequest } from "@/features/placement-approval/infrastructure/queries";
import { applyAdminDiscountAction } from "@/features/payments/application/actions";
import { ensurePaymentOrderForApproval } from "@/features/payments/application/orders";
import { DiscountApplyForm } from "@/features/payments/presentation/discount-form";

export default async function PlacementRequestPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const actor = await requireAdminRoutePermission("placement_requests.view");
  const { requestId } = await params;
  let item = await getPlacementApprovalRequest(requestId);
  if (!item) notFound();
  if (item.status === "APPROVED" && !item.paymentOrder) {
    await ensurePaymentOrderForApproval(item.id, actor.userId);
    item = await getPlacementApprovalRequest(requestId);
    if (!item) notFound();
  }
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">
            {item.status === "APPROVED" ? "تأییدشده" : "در انتظار تأیید"}
          </p>
          <h1>{item.suggestedCourse.title}</h1>
          <p>
            آزمون {item.placementAttempt.test.title} · امتیاز {item.score}
          </p>
        </div>
      </header>
      <section className="catalog-editor__section">
        <h2>زبان‌آموز</h2>
        <p>{getUserDisplayName(item.user.profile)}</p>
        <p>
          <bdi dir="ltr">
            {formatPhoneForAuthorizedAdmin(item.user.phoneNumber)}
          </bdi>
        </p>
        <p>قیمت: {formatRial(item.suggestedCourse.priceRial) ?? "ثبت نشده"}</p>
        <p>ثبت درخواست: {item.createdAt.toLocaleString("fa-IR")}</p>
        {item.approvedAt ? (
          <p>
            تأیید: {item.approvedAt.toLocaleString("fa-IR")} توسط{" "}
            {item.approvedByUser
              ? getUserDisplayName(
                  item.approvedByUser.profile,
                  formatPhoneForAuthorizedAdmin(
                    item.approvedByUser.phoneNumber,
                  ),
                )
              : "مدیر"}
          </p>
        ) : null}
        <p>
          وضعیت پرداخت:{" "}
          {item.paymentOrder?.status === "PAID"
            ? "پرداخت شده"
            : item.status === "APPROVED"
              ? "در انتظار پرداخت"
              : "پرداخت نشده"}
        </p>
        {item.paymentOrder?.status === "PAID" ? (
          <>
            <p>مبلغ: {formatRial(item.paymentOrder.payableAmountRial)}</p>
            <p>تاریخ: {item.paymentOrder.paidAt?.toLocaleString("fa-IR")}</p>
            <p>
              RefNum:{" "}
              <bdi dir="ltr">
                {item.paymentOrder.attempts[0]?.refNum ?? "پرداخت رایگان"}
              </bdi>
            </p>
          </>
        ) : null}
      </section>
      {item.paymentOrder?.status === "PENDING" &&
      actor.permissions.has("discount_codes.edit") ? (
        <section className="catalog-editor__section">
          <h2>تخفیف پرداخت</h2>
          <DiscountApplyForm
            action={applyAdminDiscountAction}
            approvalId={item.id}
            defaultCode={item.paymentOrder.discountCodeSnapshot}
            orderId={item.paymentOrder.id}
          />
        </section>
      ) : null}
      {item.status === "PENDING_CONFIRMATION" &&
      actor.permissions.has("placement_requests.approve") ? (
        <form action={approvePlacementRequestAction}>
          <input name="requestId" type="hidden" value={item.id} />
          <button className="ui-button ui-button--primary" type="submit">
            تأیید دوره پیشنهادی
          </button>
        </form>
      ) : null}
    </section>
  );
}
