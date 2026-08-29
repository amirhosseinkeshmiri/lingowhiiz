"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/server/errors/app-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";

import {
  rewardPrizeInputSchema,
  rewardSegmentInputSchema,
  rewardWheelInputSchema,
} from "../domain/validation";

export type RewardActionState = {
  ok: boolean;
  message: string;
  redirectTo?: string;
};

function checked(form: FormData, key: string) {
  return form.get(key) === "on" || form.get(key) === "true";
}

async function actionContext() {
  const incoming = await headers();
  assertSameOriginHeaders(incoming);
  return { requestId: resolveRequestId(incoming.get("x-request-id")) };
}

function failure(error: unknown, fallback: string): RewardActionState {
  if (error instanceof z.ZodError)
    return { ok: false, message: "مقادیر فرم کامل یا معتبر نیستند." };
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  )
    return {
      ok: false,
      message: "مقدار یکتا یا ترتیب انتخاب‌شده قبلاً استفاده شده است.",
    };
  return { ok: false, message: actionErrorMessage(error, fallback) };
}

export async function saveRewardWheelAction(
  _state: RewardActionState,
  form: FormData,
): Promise<RewardActionState> {
  try {
    const rawId = String(form.get("id") ?? "");
    const actor = await requireAdminRoutePermission(
      rawId ? "reward_wheels.edit" : "reward_wheels.create",
    );
    const { requestId } = await actionContext();
    const input = rewardWheelInputSchema.parse({
      id: rawId,
      internalName: form.get("internalName"),
      title: form.get("title"),
      slug: form.get("slug"),
      publicDescription: form.get("publicDescription"),
      ctaLabel: form.get("ctaLabel"),
      resultHelpText: form.get("resultHelpText"),
      spinPolicy: form.get("spinPolicy"),
      startsAt: form.get("startsAt"),
      endsAt: form.get("endsAt"),
      isActive: checked(form, "isActive"),
      intent: form.get("intent"),
    });
    if (["publish", "unpublish", "archive"].includes(input.intent))
      await requireAdminRoutePermission("reward_wheels.publish");
    const saved = await getPrisma().$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended('reward-wheel-publication', 0))::text AS lock`;
        const existing = input.id
          ? await tx.rewardWheel.findUnique({ where: { id: input.id } })
          : null;
        if (input.id && !existing) throw new NotFoundError("گردونه پیدا نشد.");
        if (input.intent === "publish") {
          if (!input.id)
            throw new ValidationError(
              "ابتدا پیش‌نویس گردونه و بخش‌های آن را ذخیره کنید.",
            );
          const [segmentCount, otherPublished] = await Promise.all([
            tx.rewardWheelSegment.count({
              where: {
                wheelId: input.id,
                isActive: true,
                weight: { gt: 0 },
                prize: {
                  isActive: true,
                  OR: [{ stock: null }, { stock: { gt: 0 } }],
                },
              },
            }),
            tx.rewardWheel.findFirst({
              where: {
                status: "PUBLISHED",
                ...(input.id ? { id: { not: input.id } } : {}),
              },
              select: { id: true },
            }),
          ]);
          if (segmentCount < 4 || segmentCount > 12)
            throw new ValidationError(
              "برای انتشار، بین ۴ تا ۱۲ بخش فعال و واجد شرایط لازم است.",
            );
          if (otherPublished)
            throw new ConflictError(
              "ابتدا انتشار گردونه عمومی فعلی را لغو کنید.",
            );
        }
        const status =
          input.intent === "publish"
            ? "PUBLISHED"
            : input.intent === "archive"
              ? "ARCHIVED"
              : input.intent === "unpublish"
                ? "DRAFT"
                : (existing?.status ?? "DRAFT");
        const data = {
          internalName: input.internalName,
          title: input.title,
          slug: input.slug,
          publicDescription: input.publicDescription,
          ctaLabel: input.ctaLabel,
          resultHelpText: input.resultHelpText,
          spinPolicy: input.spinPolicy,
          startsAt: input.startsAt,
          endsAt: input.endsAt,
          isActive: input.isActive,
          status: status as "DRAFT" | "PUBLISHED" | "ARCHIVED",
          publishedAt:
            status === "PUBLISHED"
              ? (existing?.publishedAt ?? new Date())
              : null,
          archivedAt: status === "ARCHIVED" ? new Date() : null,
        };
        const wheel = existing
          ? await tx.rewardWheel.update({ where: { id: existing.id }, data })
          : await tx.rewardWheel.create({ data });
        await tx.auditLog.create({
          data: {
            actorUserId: actor.userId,
            requestId,
            action: existing
              ? `rewards.wheel_${input.intent === "save" ? "updated" : input.intent}`
              : "rewards.wheel_created",
            entityType: "RewardWheel",
            entityId: wheel.id,
            metadata: {
              previousStatus: existing?.status ?? null,
              status: wheel.status,
              isActive: wheel.isActive,
              spinPolicy: wheel.spinPolicy,
            },
          },
        });
        return wheel;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    revalidatePath("/wheel");
    revalidatePath("/admin/reward-wheels");
    return {
      ok: true,
      message: "گردونه ذخیره شد.",
      redirectTo: `/admin/reward-wheels/${saved.id}/edit`,
    };
  } catch (error) {
    return failure(error, "ذخیره گردونه انجام نشد.");
  }
}

export async function saveRewardPrizeAction(
  _state: RewardActionState,
  form: FormData,
): Promise<RewardActionState> {
  try {
    const actor = await requireAdminRoutePermission("reward_wheels.edit");
    const { requestId } = await actionContext();
    const input = rewardPrizeInputSchema.parse({
      id: String(form.get("id") ?? ""),
      internalName: form.get("internalName"),
      publicTitle: form.get("publicTitle"),
      shortDescription: form.get("shortDescription"),
      type: form.get("type"),
      isActive: checked(form, "isActive"),
      value: String(form.get("value") ?? ""),
      unit: form.get("unit"),
      stock: String(form.get("stock") ?? ""),
      expiresAfterDays: String(form.get("expiresAfterDays") ?? ""),
    });
    const { id, value, stock, expiresAfterDays, ...rest } = input;
    const prize = await getPrisma().$transaction(
      async (tx) => {
        if (id)
          await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`reward-prize:${id}`}, 0))::text AS lock`;
        const before = id
          ? await tx.rewardPrize.findUnique({ where: { id } })
          : null;
        if (id && !before) throw new NotFoundError("جایزه پیدا نشد.");
        const saved = before
          ? await tx.rewardPrize.update({
              where: { id },
              data: {
                ...rest,
                value: value === "" ? null : value,
                stock: stock === "" ? null : stock,
                expiresAfterDays:
                  expiresAfterDays === "" ? null : expiresAfterDays,
              },
            })
          : await tx.rewardPrize.create({
              data: {
                ...rest,
                value: value === "" ? null : value,
                stock: stock === "" ? null : stock,
                expiresAfterDays:
                  expiresAfterDays === "" ? null : expiresAfterDays,
              },
            });
        await tx.auditLog.create({
          data: {
            actorUserId: actor.userId,
            requestId,
            action: before ? "rewards.prize_updated" : "rewards.prize_created",
            entityType: "RewardPrize",
            entityId: saved.id,
            metadata: {
              previousStock: before?.stock ?? null,
              stock: saved.stock,
              previousActive: before?.isActive ?? null,
              isActive: saved.isActive,
            },
          },
        });
        return saved;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    revalidatePath("/wheel");
    revalidatePath("/admin/reward-wheels");
    return { ok: true, message: `جایزه «${prize.publicTitle}» ذخیره شد.` };
  } catch (error) {
    return failure(error, "ذخیره جایزه انجام نشد.");
  }
}

export async function saveRewardSegmentAction(
  _state: RewardActionState,
  form: FormData,
): Promise<RewardActionState> {
  try {
    const actor = await requireAdminRoutePermission("reward_wheels.edit");
    const { requestId } = await actionContext();
    const input = rewardSegmentInputSchema.parse({
      id: String(form.get("id") ?? ""),
      wheelId: form.get("wheelId"),
      prizeId: form.get("prizeId"),
      label: form.get("label"),
      icon: form.get("icon"),
      weight: form.get("weight"),
      sortOrder: form.get("sortOrder"),
      isActive: checked(form, "isActive"),
    });
    const { id, ...data } = input;
    const before = id
      ? await getPrisma().rewardWheelSegment.findUnique({ where: { id } })
      : null;
    if (id && (!before || before.wheelId !== input.wheelId))
      throw new NotFoundError("بخش گردونه پیدا نشد.");
    const segment = await getPrisma().$transaction(async (tx) => {
      const saved = before
        ? await tx.rewardWheelSegment.update({ where: { id }, data })
        : await tx.rewardWheelSegment.create({ data });
      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId,
          action: before
            ? "rewards.segment_updated"
            : "rewards.segment_created",
          entityType: "RewardWheelSegment",
          entityId: saved.id,
          metadata: {
            wheelId: saved.wheelId,
            previousWeight: before?.weight.toString() ?? null,
            weight: saved.weight.toString(),
            previousPrizeId: before?.prizeId ?? null,
            prizeId: saved.prizeId,
          },
        },
      });
      return saved;
    });
    revalidatePath("/wheel");
    revalidatePath(`/admin/reward-wheels/${segment.wheelId}/edit`);
    return { ok: true, message: "بخش گردونه ذخیره شد." };
  } catch (error) {
    return failure(error, "ذخیره بخش گردونه انجام نشد.");
  }
}

export async function removeRewardSegmentAction(form: FormData) {
  const actor = await requireAdminRoutePermission("reward_wheels.edit");
  const { requestId } = await actionContext();
  const id = z.string().uuid().parse(form.get("id"));
  const saved = await getPrisma().$transaction(async (tx) => {
    const segment = await tx.rewardWheelSegment.findUniqueOrThrow({
      where: { id },
    });
    const used = await tx.rewardWheelSpin.count({ where: { segmentId: id } });
    if (used)
      await tx.rewardWheelSegment.update({
        where: { id },
        data: { isActive: false },
      });
    else await tx.rewardWheelSegment.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorUserId: actor.userId,
        requestId,
        action: used ? "rewards.segment_disabled" : "rewards.segment_removed",
        entityType: "RewardWheelSegment",
        entityId: id,
        metadata: { wheelId: segment.wheelId, historicalUse: used > 0 },
      },
    });
    return segment;
  });
  revalidatePath("/wheel");
  revalidatePath(`/admin/reward-wheels/${saved.wheelId}/edit`);
}

export async function updateRewardFulfillmentAction(form: FormData) {
  const actor = await requireAdminRoutePermission(
    "reward_wheel_results.manage",
  );
  const { requestId } = await actionContext();
  const input = z
    .object({
      id: z.string().uuid(),
      status: z.enum(["AWARDED", "FULFILLED", "CANCELLED"]),
    })
    .parse({ id: form.get("id"), status: form.get("status") });
  await getPrisma().$transaction(async (tx) => {
    const before = await tx.rewardWheelSpin.findUnique({
      where: { id: input.id },
    });
    if (!before || before.fulfillmentStatus === "NOT_APPLICABLE")
      throw new ValidationError("این نتیجه قابل تغییر نیست.");
    const now = new Date();
    await tx.rewardWheelSpin.update({
      where: { id: input.id },
      data: {
        fulfillmentStatus: input.status,
        fulfilledAt: input.status === "FULFILLED" ? now : null,
        cancelledAt: input.status === "CANCELLED" ? now : null,
      },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: actor.userId,
        requestId,
        action: "rewards.fulfillment_updated",
        entityType: "RewardWheelSpin",
        entityId: input.id,
        metadata: {
          previousStatus: before.fulfillmentStatus,
          status: input.status,
        },
      },
    });
  });
  revalidatePath("/admin/reward-wheels/results");
}
