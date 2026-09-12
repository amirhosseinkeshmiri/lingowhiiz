"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { requirePermission } from "@/features/authorization/application/guards";
import {
  assertDiscountIsUsable,
  calculateDiscount,
  normalizeDiscountCode,
} from "@/features/payments/domain/discount";
import { paymentAttemptActiveAfter } from "@/features/payments/domain/payment-attempt";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import { ConflictError, ValidationError } from "@/server/errors/app-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";

const schema = z.object({
  requestId: z.string().uuid(),
  approvedCourseId: z.string().uuid(),
  discountCode: z.string().trim().max(80).default(""),
  confirmOverride: z.string().optional(),
});
export type PlacementApprovalActionState = { ok: boolean; message: string };
async function actionContext() {
  const actor = await requirePermission("placement_requests.approve");
  const incoming = await headers();
  assertSameOriginHeaders(incoming);
  return { actor, requestId: resolveRequestId(incoming.get("x-request-id")) };
}
async function selectableCourse(tx: Prisma.TransactionClient, id: string) {
  const course = await tx.course.findFirst({
    where: { id, status: "PUBLISHED" },
    select: { id: true, priceRial: true },
  });
  if (!course?.priceRial || course.priceRial <= 0n)
    throw new ValidationError("دوره نهایی منتشرشده با قیمت معتبر انتخاب کنید.");
  return { ...course, priceRial: course.priceRial };
}
function refresh(item: { id: string; placementAttemptId: string }) {
  revalidatePath("/admin/placement-requests");
  revalidatePath(`/admin/placement-requests/${item.id}`);
  revalidatePath("/account");
  revalidatePath(`/placement-test/results/${item.placementAttemptId}`);
  revalidatePath(`/account/course-payment/${item.id}`);
}

async function approvePlacementRequest(formData: FormData) {
  const { actor, requestId } = await actionContext();
  const input = schema.parse(Object.fromEntries(formData));
  const approval = await getPrisma().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.requestId}, 0))`;
    const current = await tx.placementApprovalRequest.findUniqueOrThrow({
      where: { id: input.requestId },
      select: {
        id: true,
        userId: true,
        status: true,
        suggestedCourseId: true,
        approvedCourseId: true,
        placementAttemptId: true,
      },
    });
    if (current.status === "APPROVED") return current;
    const override = current.suggestedCourseId !== input.approvedCourseId;
    if (override && input.confirmOverride !== "on")
      throw new ValidationError(
        "تفاوت دوره نهایی با پیشنهاد آزمون باید تأیید شود.",
      );
    const course = await selectableCourse(tx, input.approvedCourseId);
    let discount: { id: string; code: string } | null = null;
    let quote = { discountAmountRial: 0n, payableAmountRial: course.priceRial };
    if (input.discountCode) {
      const found = await tx.discountCode.findUnique({
        where: { code: normalizeDiscountCode(input.discountCode) },
      });
      if (!found) throw new ValidationError("کد تخفیف معتبر نیست.");
      assertDiscountIsUsable(found);
      quote = calculateDiscount({
        originalAmountRial: course.priceRial,
        type: found.type,
        value: found.value,
      });
      discount = found;
    }
    const updated = await tx.placementApprovalRequest.update({
      where: { id: current.id },
      data: {
        status: "APPROVED",
        approvedCourseId: course.id,
        approvedAt: new Date(),
        approvedByUserId: actor.userId,
      },
    });
    const order = await tx.paymentOrder.create({
      data: {
        userId: current.userId,
        courseId: course.id,
        placementApprovalRequestId: current.id,
        originalAmountRial: course.priceRial,
        ...quote,
        discountCodeId: discount?.id ?? null,
        discountCodeSnapshot: discount?.code ?? null,
      },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: actor.userId,
        requestId,
        action: "placement.approval_approved",
        entityType: "PlacementApprovalRequest",
        entityId: current.id,
        metadata: {
          suggestedCourseId: current.suggestedCourseId,
          approvedCourseId: course.id,
          override,
          orderId: order.id,
          amountRial: order.originalAmountRial.toString(),
        },
      },
    });
    return updated;
  });
  refresh(approval);
}

async function changeApprovedCourse(formData: FormData) {
  const { actor, requestId } = await actionContext();
  const input = schema
    .omit({ discountCode: true })
    .parse(Object.fromEntries(formData));
  const approval = await getPrisma().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.requestId}, 0))`;
    const current = await tx.placementApprovalRequest.findUniqueOrThrow({
      where: { id: input.requestId },
      include: { paymentOrder: { include: { discountCode: true } } },
    });
    if (current.status !== "APPROVED" || !current.paymentOrder)
      throw new ConflictError("ابتدا درخواست را تأیید کنید.");
    if (current.paymentOrder.status === "PAID")
      throw new ConflictError(
        "پرداخت انجام شده؛ دوره نهایی دیگر از این بخش قابل تغییر نیست.",
      );
    const blockingAttempt = await tx.paymentAttempt.findFirst({
      where: {
        orderId: current.paymentOrder.id,
        OR: [
          { status: "VERIFIED" },
          {
            status: { in: ["CREATED", "REDIRECT_READY"] },
            createdAt: { gt: paymentAttemptActiveAfter() },
          },
        ],
      },
      select: { id: true, status: true },
    });
    if (blockingAttempt?.status === "VERIFIED")
      throw new ConflictError(
        "پرداخت تأیید شده است؛ دوره نهایی دیگر قابل تغییر نیست.",
      );
    if (blockingAttempt)
      throw new ConflictError(
        "به‌دلیل وجود پرداخت در جریان، تغییر دوره نهایی ممکن نیست.",
      );
    const override = current.suggestedCourseId !== input.approvedCourseId;
    if (override && input.confirmOverride !== "on")
      throw new ValidationError(
        "تفاوت دوره نهایی با پیشنهاد آزمون باید تأیید شود.",
      );
    const course = await selectableCourse(tx, input.approvedCourseId);
    let discountCodeId: string | null = null;
    let discountCodeSnapshot: string | null = null;
    let quote = { discountAmountRial: 0n, payableAmountRial: course.priceRial };
    if (current.paymentOrder.discountCode) {
      try {
        assertDiscountIsUsable(current.paymentOrder.discountCode);
        quote = calculateDiscount({
          originalAmountRial: course.priceRial,
          type: current.paymentOrder.discountCode.type,
          value: current.paymentOrder.discountCode.value,
        });
        discountCodeId = current.paymentOrder.discountCode.id;
        discountCodeSnapshot = current.paymentOrder.discountCode.code;
      } catch {
        /* Invalid current code is removed instead of copying stale money. */
      }
    }
    await tx.placementApprovalRequest.update({
      where: { id: current.id },
      data: { approvedCourseId: course.id },
    });
    await tx.paymentOrder.update({
      where: { id: current.paymentOrder.id },
      data: {
        courseId: course.id,
        originalAmountRial: course.priceRial,
        ...quote,
        discountCodeId,
        discountCodeSnapshot,
      },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: actor.userId,
        requestId,
        action: "placement.approved_course_changed",
        entityType: "PlacementApprovalRequest",
        entityId: current.id,
        metadata: {
          suggestedCourseId: current.suggestedCourseId,
          oldApprovedCourseId: current.approvedCourseId,
          approvedCourseId: course.id,
          override,
        },
      },
    });
    return current;
  });
  refresh(approval);
}

function failure(
  error: unknown,
  fallback: string,
): PlacementApprovalActionState {
  return { ok: false, message: actionErrorMessage(error, fallback) };
}

export async function approvePlacementRequestAction(
  _state: PlacementApprovalActionState,
  formData: FormData,
): Promise<PlacementApprovalActionState> {
  try {
    await approvePlacementRequest(formData);
    return { ok: true, message: "دوره نهایی تأیید و پرداخت فعال شد." };
  } catch (error) {
    return failure(error, "تأیید دوره نهایی انجام نشد.");
  }
}

export async function changeApprovedCourseAction(
  _state: PlacementApprovalActionState,
  formData: FormData,
): Promise<PlacementApprovalActionState> {
  try {
    await changeApprovedCourse(formData);
    return { ok: true, message: "دوره نهایی و مبلغ سفارش به‌روز شد." };
  } catch (error) {
    return failure(error, "تغییر دوره نهایی انجام نشد.");
  }
}
