import "server-only";

import { Prisma } from "@prisma/client";

import { getPrisma } from "@/server/database/prisma";
import { ConflictError, ValidationError } from "@/server/errors/app-error";

import { rewardCampaignState } from "../domain/eligibility";
import { selectWeightedReward } from "../domain/selection";

export function serializeRewardResult(spin: {
  segment: { sortOrder: number };
  segmentLabelSnapshot: string;
  prizeTitleSnapshot: string;
  prizeDescriptionSnapshot: string | null;
  prizeTypeSnapshot: string;
  fulfillmentStatus: string;
  spunAt: Date;
}) {
  return {
    segmentOrder: spin.segment.sortOrder,
    segmentLabel: spin.segmentLabelSnapshot,
    prizeTitle: spin.prizeTitleSnapshot,
    prizeDescription: spin.prizeDescriptionSnapshot,
    winning: spin.prizeTypeSnapshot !== "NONE",
    fulfillmentStatus: spin.fulfillmentStatus,
    spunAt: spin.spunAt.toISOString(),
  };
}

export async function spinRewardWheel(input: {
  userId: string;
  requestId: string;
  now?: Date;
  randomBelow?: (maximumExclusive: number) => number;
}) {
  const now = input.now ?? new Date();
  try {
    return await getPrisma().$transaction(
      async (tx) => {
        const wheel = await tx.rewardWheel.findFirst({
          where: { status: "PUBLISHED" },
          orderBy: { publishedAt: "desc" },
          include: {
            segments: {
              where: { isActive: true },
              orderBy: { sortOrder: "asc" },
              include: { prize: true },
            },
          },
        });
        if (!wheel) throw new ValidationError("گردونه فعالی در دسترس نیست.");
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${input.userId}:${wheel.id}`}, 0))::text AS lock`;
        const existing = await tx.rewardWheelSpin.findUnique({
          where: {
            userId_wheelId: { userId: input.userId, wheelId: wheel.id },
          },
          include: { segment: { select: { sortOrder: true } } },
        });
        if (existing)
          throw new ConflictError("شما قبلاً در این گردونه شرکت کرده‌اید.");
        if (rewardCampaignState(wheel, now) !== "ACTIVE")
          throw new ConflictError("این گردونه اکنون فعال نیست.");
        const segment = selectWeightedReward(
          wheel.segments.map((item) => ({
            ...item,
            weight: item.weight.toNumber(),
          })),
          input.randomBelow,
        );
        if (segment.prize.stock !== null) {
          await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`reward-prize:${segment.prize.id}`}, 0))::text AS lock`;
          const reserved = await tx.rewardPrize.updateMany({
            where: { id: segment.prize.id, isActive: true, stock: { gt: 0 } },
            data: { stock: { decrement: 1 } },
          });
          if (reserved.count !== 1)
            throw new ConflictError(
              "این جایزه لحظاتی پیش تمام شد؛ دوباره تلاش کنید.",
            );
        }
        const spin = await tx.rewardWheelSpin.create({
          data: {
            userId: input.userId,
            wheelId: wheel.id,
            segmentId: segment.id,
            prizeId: segment.prize.id,
            segmentLabelSnapshot: segment.label,
            segmentWeightSnapshot: segment.weight,
            prizeTitleSnapshot: segment.prize.publicTitle,
            prizeDescriptionSnapshot: segment.prize.shortDescription,
            prizeTypeSnapshot: segment.prize.type,
            prizeValueSnapshot: segment.prize.value,
            prizeUnitSnapshot: segment.prize.unit,
            fulfillmentStatus:
              segment.prize.type === "NONE" ? "NOT_APPLICABLE" : "AWARDED",
          },
          include: { segment: { select: { sortOrder: true } } },
        });
        await tx.auditLog.create({
          data: {
            actorUserId: input.userId,
            requestId: input.requestId,
            action: "rewards.spin_completed",
            entityType: "RewardWheelSpin",
            entityId: spin.id,
            metadata: {
              wheelId: wheel.id,
              winning: segment.prize.type !== "NONE",
            },
          },
        });
        return serializeRewardResult(spin);
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 8_000,
      },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    )
      throw new ConflictError("شما قبلاً در این گردونه شرکت کرده‌اید.");
    throw error;
  }
}
