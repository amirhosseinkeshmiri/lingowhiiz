import "server-only";

import { getPrisma } from "@/server/database/prisma";

import { rewardCampaignState, rewardEligibility } from "../domain/eligibility";
import { serializeRewardResult } from "../application/spin-service";

export async function getPublicRewardWheel(
  userId: string | null,
  now = new Date(),
) {
  const wheel = await getPrisma().rewardWheel.findFirst({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    include: {
      segments: {
        where: { isActive: true, prize: { isActive: true } },
        orderBy: { sortOrder: "asc" },
        include: { prize: { select: { stock: true } } },
      },
    },
  });
  if (!wheel) return null;
  const existing = userId
    ? await getPrisma().rewardWheelSpin.findUnique({
        where: { userId_wheelId: { userId, wheelId: wheel.id } },
        include: { segment: { select: { sortOrder: true } } },
      })
    : null;
  const availableSegments = wheel.segments.filter(
    ({ prize }) => prize.stock === null || prize.stock > 0,
  );
  const state = rewardCampaignState(wheel, now);
  return {
    title: wheel.title,
    description: wheel.publicDescription,
    ctaLabel: wheel.ctaLabel,
    helpText: wheel.resultHelpText,
    state,
    segments: wheel.segments.map(({ label, icon, sortOrder }) => ({
      label,
      icon,
      order: sortOrder,
    })),
    eligibility: rewardEligibility({
      state,
      authenticated: Boolean(userId),
      alreadySpun: Boolean(existing),
      eligibleSegmentCount: availableSegments.length,
    }),
    result: existing ? serializeRewardResult(existing) : null,
  };
}
