import { notFound } from "next/navigation";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { formatRial } from "@/features/catalog/domain/money";
import { approvePlacementRequestAction } from "@/features/placement-approval/application/actions";
import { getPlacementApprovalRequest } from "@/features/placement-approval/infrastructure/queries";

export default async function PlacementRequestPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const actor = await requireAdminRoutePermission("placement_requests.view");
  const { requestId } = await params;
  const item = await getPlacementApprovalRequest(requestId);
  if (!item) notFound();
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
      </section>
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
