import { notFound } from "next/navigation";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { formatRial } from "@/features/catalog/domain/money";
import {
  getApprovalCourseOptions,
  getPlacementApprovalRequest,
} from "@/features/placement-approval/infrastructure/queries";
import { CourseDecisionForm } from "@/features/placement-approval/presentation/course-decision-form";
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
  const canApprove = actor.permissions.has("placement_requests.approve");
  if (item.status === "APPROVED" && !item.paymentOrder && canApprove) {
    await ensurePaymentOrderForApproval(item.id, actor.userId);
    item = await getPlacementApprovalRequest(requestId);
    if (!item) notFound();
  }
  const courses = canApprove
    ? await getApprovalCourseOptions(
        item.suggestedCourse.languageId,
        item.approvedCourse?.id,
      )
    : [];
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">
            {item.status === "APPROVED" ? "تأییدشده" : "در انتظار تأیید"}
          </p>
          <h1>{item.approvedCourse?.title ?? item.suggestedCourse.title}</h1>
          <p>
            آزمون {item.placementAttempt.test.title} · امتیاز {item.score}
          </p>
        </div>
      </header>
      <section className="catalog-editor__section">
        <h2>زبان‌آموز</h2>
        <p>نام: {item.user.profile?.firstName ?? "ثبت نشده"}</p>
        <p>نام خانوادگی: {item.user.profile?.lastName ?? "ثبت نشده"}</p>
        <p>
          <a href={`tel:${item.user.phoneNumber}`}>
            <bdi dir="ltr">
              {formatPhoneForAuthorizedAdmin(item.user.phoneNumber)}
            </bdi>
          </a>
        </p>
        <p>
          پیشنهاد خودکار آزمون: <strong>{item.suggestedCourse.title}</strong>
        </p>
        <p>
          دوره نهایی:{" "}
          <strong>{item.approvedCourse?.title ?? "هنوز تعیین نشده"}</strong>
          {item.approvedCourse &&
          item.approvedCourse.id !== item.suggestedCourse.id
            ? " · تغییر پس از مصاحبه"
            : ""}
        </p>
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
      {canApprove && item.paymentOrder?.status !== "PAID" ? (
        <CourseDecisionForm
          approved={item.status === "APPROVED"}
          approvedCourseId={item.approvedCourse?.id ?? null}
          courses={courses}
          requestId={item.id}
          suggestedCourseId={item.suggestedCourse.id}
        />
      ) : null}
      {item.paymentOrder?.status === "PAID" ? (
        <div className="ui-alert ui-alert--information">
          پرداخت انجام شده؛ دوره نهایی دیگر از این بخش قابل تغییر نیست.
        </div>
      ) : null}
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
    </section>
  );
}
