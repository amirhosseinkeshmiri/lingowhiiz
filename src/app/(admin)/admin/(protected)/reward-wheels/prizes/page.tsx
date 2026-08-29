import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { PrizeEditor } from "@/features/rewards/presentation/admin-editors";
import { getPrisma } from "@/server/database/prisma";

export default async function RewardPrizesPage() {
  await requireAdminRoutePermission("reward_wheels.edit");
  const prizes = await getPrisma().rewardPrize.findMany({
    orderBy: { createdAt: "desc" },
  });
  return (
    <section className="admin-page reward-admin">
      <header className="admin-page-heading">
        <p>تعریف مستقل جایزه</p>
        <h1>جایزه‌های گردونه</h1>
        <p>موجودی خالی یعنی نامحدود؛ صفر یعنی جایزه تمام شده است.</p>
      </header>
      <section className="reward-admin-section">
        <h2>جایزه جدید</h2>
        <PrizeEditor />
      </section>
      <section className="reward-admin-section">
        <h2>جایزه‌های موجود</h2>
        <div className="reward-admin-list">
          {prizes.map((prize) => (
            <PrizeEditor key={prize.id} prize={prize} />
          ))}
        </div>
      </section>
    </section>
  );
}
