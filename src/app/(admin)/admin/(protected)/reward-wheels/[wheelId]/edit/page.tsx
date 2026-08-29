import { notFound } from "next/navigation";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  SegmentEditor,
  WheelEditor,
} from "@/features/rewards/presentation/admin-editors";
import { RewardWheelExperience } from "@/features/rewards/presentation/reward-wheel";
import { getPrisma } from "@/server/database/prisma";

import "@/app/(public)/wheel/wheel.css";

export default async function EditRewardWheelPage({
  params,
}: {
  params: Promise<{ wheelId: string }>;
}) {
  await requireAdminRoutePermission("reward_wheels.edit");
  const { wheelId } = await params;
  const [wheel, prizes] = await Promise.all([
    getPrisma().rewardWheel.findUnique({
      where: { id: wheelId },
      include: { segments: { orderBy: { sortOrder: "asc" } } },
    }),
    getPrisma().rewardPrize.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, publicTitle: true, isActive: true },
    }),
  ]);
  if (!wheel) notFound();
  return (
    <section className="admin-page reward-admin">
      <header className="admin-page-heading">
        <p>{wheel.status}</p>
        <h1>{wheel.internalName}</h1>
        <p>پیش‌نمایش عمومی را پس از ذخیره در مسیر /wheel بررسی کنید.</p>
      </header>
      <WheelEditor wheel={wheel} />
      {wheel.segments.length ? (
        <section
          className="reward-admin-section"
          aria-labelledby="wheel-preview-title"
        >
          <h2 id="wheel-preview-title">پیش‌نمایش گردونه</h2>
          <RewardWheelExperience
            segments={wheel.segments
              .filter(({ isActive }) => isActive)
              .map(({ label, icon, sortOrder }) => ({
                label,
                icon,
                order: sortOrder,
              }))}
            ctaLabel={wheel.ctaLabel}
            authenticated
            eligible={false}
            reason="INACTIVE"
            initialResult={null}
            helpText={wheel.resultHelpText}
          />
        </section>
      ) : null}
      <section className="reward-admin-section">
        <h2>بخش‌های گردونه</h2>
        <p>
          حد انتشار ۴ تا ۱۲ بخش فعال است. بخش استفاده‌شده به‌جای حذف، غیرفعال
          می‌شود.
        </p>
        <div className="reward-admin-list">
          {wheel.segments.map((segment) => (
            <SegmentEditor
              key={segment.id}
              wheelId={wheel.id}
              segment={segment}
              prizes={prizes}
            />
          ))}
        </div>
        {wheel.segments.length < 12 ? (
          <>
            <h3>افزودن بخش</h3>
            <SegmentEditor wheelId={wheel.id} prizes={prizes} />
          </>
        ) : null}
      </section>
    </section>
  );
}
