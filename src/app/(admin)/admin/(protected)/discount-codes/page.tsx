import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { formatRial } from "@/features/catalog/domain/money";
import { DiscountEditor } from "@/features/payments/presentation/discount-editor";
import { getPrisma } from "@/server/database/prisma";

export default async function DiscountCodesPage() {
  const actor = await requireAdminRoutePermission("discount_codes.view");
  const codes = await getPrisma().discountCode.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      paymentOrders: { where: { status: "PAID" }, select: { id: true } },
    },
  });
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">پرداخت</p>
          <h1>کدهای تخفیف</h1>
          <p>کدهای عمومی، بازه اعتبار و استفاده‌های موفق را مدیریت کنید.</p>
        </div>
      </header>
      <div className="reward-admin-list">
        {codes.map((code) => (
          <article className="reward-admin-card" key={code.id}>
            <span
              className={`catalog-status ${code.isActive ? "is-published" : "is-archived"}`}
            >
              {code.isActive ? "فعال" : "غیرفعال"}
            </span>
            <h2>
              <bdi dir="ltr">{code.code}</bdi>
            </h2>
            <p>
              {code.type === "PERCENT"
                ? `${code.value.toString()}٪`
                : formatRial(code.value)}{" "}
              · {code.paymentOrders.length.toLocaleString("fa-IR")} استفاده موفق
            </p>
            <p>
              {code.startsAt
                ? `از ${code.startsAt.toLocaleString("fa-IR")}`
                : "بدون تاریخ شروع"}{" "}
              ·{" "}
              {code.expiresAt
                ? `تا ${code.expiresAt.toLocaleString("fa-IR")}`
                : "بدون تاریخ پایان"}
            </p>
            {actor.permissions.has("discount_codes.edit") ? (
              <DiscountEditor discount={code} />
            ) : null}
          </article>
        ))}
      </div>
      {actor.permissions.has("discount_codes.edit") ? (
        <section>
          <h2>کد تخفیف جدید</h2>
          <DiscountEditor />
        </section>
      ) : null}
    </section>
  );
}
