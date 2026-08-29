import Link from "next/link";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { WheelEditor } from "@/features/rewards/presentation/admin-editors";
import { getPrisma } from "@/server/database/prisma";

export default async function RewardWheelsAdminPage() {
  const context = await requireAdminRoutePermission("reward_wheels.view");
  const [wheels, totalSpins, winningSpins, fulfilled, finitePrizes] =
    await Promise.all([
      getPrisma().rewardWheel.findMany({
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { segments: true, spins: true } } },
      }),
      getPrisma().rewardWheelSpin.count(),
      getPrisma().rewardWheelSpin.count({
        where: { prizeTypeSnapshot: { not: "NONE" } },
      }),
      getPrisma().rewardWheelSpin.count({
        where: { fulfillmentStatus: "FULFILLED" },
      }),
      getPrisma().rewardPrize.count({ where: { stock: { not: null } } }),
    ]);
  return (
    <section className="admin-page reward-admin">
      <header className="admin-page-heading reward-admin-heading">
        <div>
          <p>تعامل و جایزه</p>
          <h1>مدیریت گردونه</h1>
          <p>گردونه، جایزه‌ها، احتمال‌ها و نتایج ثبت‌شده را مدیریت کنید.</p>
        </div>
        <div className="reward-admin-actions">
          <Link
            className="ui-button ui-button--outline"
            href="/admin/reward-wheels/prizes"
          >
            جایزه‌ها
          </Link>
          {context.permissions.has("reward_wheel_results.view") ? (
            <Link
              className="ui-button ui-button--outline"
              href="/admin/reward-wheels/results"
            >
              نتایج
            </Link>
          ) : null}
        </div>
      </header>
      <div className="admin-metrics">
        <article className="admin-metric">
          <span>کل شرکت‌ها</span>
          <strong>{totalSpins}</strong>
        </article>
        <article className="admin-metric">
          <span>نتیجه برنده</span>
          <strong>{winningSpins}</strong>
        </article>
        <article className="admin-metric">
          <span>تحویل‌شده</span>
          <strong>{fulfilled}</strong>
        </article>
        <article className="admin-metric">
          <span>جایزه محدود</span>
          <strong>{finitePrizes}</strong>
        </article>
      </div>
      <div className="reward-admin-list">
        {wheels.map((wheel) => (
          <article className="reward-admin-card" key={wheel.id}>
            <span className={`catalog-status is-${wheel.status.toLowerCase()}`}>
              {wheel.status}
            </span>
            <h2>{wheel.internalName}</h2>
            <p>
              {wheel._count.segments} بخش · {wheel._count.spins} شرکت
            </p>
            <Link href={`/admin/reward-wheels/${wheel.id}/edit`}>
              ویرایش و بخش‌ها
            </Link>
          </article>
        ))}
      </div>
      {context.permissions.has("reward_wheels.create") ? (
        <section className="reward-admin-section">
          <h2>گردونه جدید</h2>
          <WheelEditor />
        </section>
      ) : null}
    </section>
  );
}
