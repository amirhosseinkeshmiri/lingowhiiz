import Link from "next/link";
import { z } from "zod";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { updateRewardFulfillmentAction } from "@/features/rewards/application/admin-actions";
import {
  formatRewardDate,
  rewardFulfillmentLabels,
} from "@/features/rewards/domain/presentation";
import { getPrisma } from "@/server/database/prisma";

const PAGE_SIZE = 25;
export default async function RewardResultsPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    status?: string;
    outcome?: string;
    wheel?: string;
    prize?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const context = await requireAdminRoutePermission(
    "reward_wheel_results.view",
  );
  const query = await searchParams;
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const status = Object.hasOwn(rewardFulfillmentLabels, query.status ?? "")
    ? (query.status as keyof typeof rewardFulfillmentLabels)
    : undefined;
  const from = /^\d{4}-\d{2}-\d{2}$/.test(query.from ?? "")
    ? new Date(`${query.from}T00:00:00.000Z`)
    : undefined;
  const to = /^\d{4}-\d{2}-\d{2}$/.test(query.to ?? "")
    ? new Date(`${query.to}T23:59:59.999Z`)
    : undefined;
  const wheelId = z.string().uuid().safeParse(query.wheel).data;
  const prizeId = z.string().uuid().safeParse(query.prize).data;
  const where = {
    ...(status ? { fulfillmentStatus: status } : {}),
    ...(query.outcome === "winning"
      ? { prizeTypeSnapshot: { not: "NONE" as const } }
      : query.outcome === "none"
        ? { prizeTypeSnapshot: "NONE" as const }
        : {}),
    ...(wheelId ? { wheelId } : {}),
    ...(prizeId ? { prizeId } : {}),
    ...(from || to
      ? {
          spunAt: {
            ...(from ? { gte: from } : {}),
            ...(to ? { lte: to } : {}),
          },
        }
      : {}),
  };
  const [spins, count, wheels, prizes] = await Promise.all([
    getPrisma().rewardWheelSpin.findMany({
      where,
      orderBy: { spunAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        user: {
          select: {
            phoneNumber: true,
            profile: {
              select: { firstName: true, lastName: true, displayName: true },
            },
          },
        },
        wheel: { select: { internalName: true } },
      },
    }),
    getPrisma().rewardWheelSpin.count({ where }),
    getPrisma().rewardWheel.findMany({
      select: { id: true, internalName: true },
    }),
    getPrisma().rewardPrize.findMany({
      select: { id: true, publicTitle: true },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const href = (target: number) =>
    `/admin/reward-wheels/results?${new URLSearchParams({ ...query, page: String(target) })}`;
  return (
    <section className="admin-page reward-admin">
      <header className="admin-page-heading">
        <p>سوابق تغییرناپذیر</p>
        <h1>شرکت‌کنندگان و نتایج</h1>
        <p>عنوان‌ها از snapshot زمان شرکت نمایش داده می‌شوند.</p>
      </header>
      <form className="reward-result-filters">
        <label>
          گردونه
          <select name="wheel" defaultValue={query.wheel ?? ""}>
            <option value="">همه</option>
            {wheels.map((item) => (
              <option key={item.id} value={item.id}>
                {item.internalName}
              </option>
            ))}
          </select>
        </label>
        <label>
          جایزه
          <select name="prize" defaultValue={query.prize ?? ""}>
            <option value="">همه</option>
            {prizes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.publicTitle}
              </option>
            ))}
          </select>
        </label>
        <label>
          وضعیت
          <select name="status" defaultValue={status ?? ""}>
            <option value="">همه</option>
            {Object.entries(rewardFulfillmentLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          نتیجه
          <select name="outcome" defaultValue={query.outcome ?? ""}>
            <option value="">همه</option>
            <option value="winning">برنده</option>
            <option value="none">بدون جایزه</option>
          </select>
        </label>
        <label>
          از تاریخ
          <input type="date" name="from" defaultValue={query.from ?? ""} />
        </label>
        <label>
          تا تاریخ
          <input type="date" name="to" defaultValue={query.to ?? ""} />
        </label>
        <button className="ui-button ui-button--primary">اعمال فیلتر</button>
      </form>
      <div className="reward-results-list">
        {spins.map((spin) => (
          <article className="reward-admin-card" key={spin.id}>
            <div>
              <strong>{spin.prizeTitleSnapshot}</strong>
              <p>
                {getUserDisplayName(spin.user.profile)} ·{" "}
                <bdi dir="ltr">
                  {formatPhoneForAuthorizedAdmin(spin.user.phoneNumber)}
                </bdi>{" "}
                · {spin.wheel.internalName}
              </p>
              <small>{formatRewardDate(spin.spunAt)}</small>
            </div>
            <span>{rewardFulfillmentLabels[spin.fulfillmentStatus]}</span>
            {context.permissions.has("reward_wheel_results.manage") &&
            spin.fulfillmentStatus !== "NOT_APPLICABLE" ? (
              <form action={updateRewardFulfillmentAction}>
                <input type="hidden" name="id" value={spin.id} />
                <select name="status" defaultValue={spin.fulfillmentStatus}>
                  <option value="AWARDED">ثبت شده</option>
                  <option value="FULFILLED">تحویل شده</option>
                  <option value="CANCELLED">لغو شده</option>
                </select>
                <button className="ui-button ui-button--outline">
                  به‌روزرسانی
                </button>
              </form>
            ) : null}
          </article>
        ))}
      </div>
      <nav className="admin-pagination" aria-label="صفحه‌بندی نتایج">
        <Link href={href(page - 1)} aria-disabled={page <= 1}>
          قبلی
        </Link>
        <span>
          صفحه {page} از {pages}
        </span>
        <Link href={href(page + 1)} aria-disabled={page >= pages}>
          بعدی
        </Link>
      </nav>
    </section>
  );
}
