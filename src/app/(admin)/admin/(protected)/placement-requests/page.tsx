import Link from "next/link";
import { z } from "zod";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { Pagination } from "@/features/catalog/presentation/pagination";
import { getPlacementApprovalRequests } from "@/features/placement-approval/infrastructure/queries";

const filtersSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  status: z.enum(["ALL", "PENDING_CONFIRMATION", "APPROVED"]).catch("ALL"),
});

export default async function PlacementRequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminRoutePermission("placement_requests.view");
  const raw = await searchParams;
  const filters = filtersSchema.parse({ page: raw.page, status: raw.status });
  const result = await getPlacementApprovalRequests(filters);
  const params = new URLSearchParams(
    filters.status === "ALL" ? {} : { status: filters.status },
  );
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">گردش کار آموزشی</p>
          <h1>درخواست‌های تأیید دوره</h1>
          <p>
            پیشنهاد تعیین سطح تا تأیید مدیر امکان ورود به مرحله پرداخت ندارد.
          </p>
        </div>
      </header>
      <form className="catalog-filters">
        <label>
          وضعیت
          <select
            className="ui-select"
            name="status"
            defaultValue={filters.status}
          >
            <option value="ALL">همه</option>
            <option value="PENDING_CONFIRMATION">در انتظار تأیید</option>
            <option value="APPROVED">تأییدشده</option>
          </select>
        </label>
        <button className="ui-button ui-button--primary ui-button--small">
          اعمال
        </button>
      </form>
      {result.items.length ? (
        <div className="catalog-admin-list">
          {result.items.map((item) => (
            <article key={item.id}>
              <div>
                <span className="catalog-status">
                  {item.status === "APPROVED" ? "تأییدشده" : "در انتظار تأیید"}
                </span>
                <h2>{item.suggestedCourse.title}</h2>
                <p>
                  {getUserDisplayName(item.user.profile)} ·{" "}
                  <a href={`tel:${item.user.phoneNumber}`}>
                    <bdi dir="ltr">
                      {formatPhoneForAuthorizedAdmin(item.user.phoneNumber)}
                    </bdi>
                  </a>
                </p>
                <p>
                  امتیاز {item.score} · {item.createdAt.toLocaleString("fa-IR")}
                </p>
                <p>
                  پیشنهاد آزمون: {item.suggestedCourse.title} · دوره نهایی:{" "}
                  {item.approvedCourse?.title ?? "هنوز تعیین نشده"}
                </p>
                {item.status === "APPROVED" ? (
                  <p>
                    وضعیت پرداخت:{" "}
                    {item.paymentOrder?.status === "PAID"
                      ? "پرداخت شده"
                      : "در انتظار پرداخت"}
                  </p>
                ) : (
                  <p>وضعیت پرداخت: پرداخت نشده</p>
                )}
              </div>
              <Link href={`/admin/placement-requests/${item.id}`}>
                بررسی درخواست
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h2>درخواستی پیدا نشد</h2>
        </div>
      )}
      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        params={params}
      />
    </section>
  );
}
