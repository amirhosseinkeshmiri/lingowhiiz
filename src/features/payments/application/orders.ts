import "server-only";

import { Prisma } from "@prisma/client";

import { getPrisma } from "@/server/database/prisma";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors/app-error";

import {
  assertDiscountIsUsable,
  calculateDiscount,
  normalizeDiscountCode,
} from "../domain/discount";
import { paymentAttemptActiveAfter } from "../domain/payment-attempt";

export async function ensurePaymentOrderForApproval(
  approvalId: string,
  actorUserId?: string,
  requestId?: string,
) {
  return getPrisma().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`payment-order:${approvalId}`}, 0))`;
    const existing = await tx.paymentOrder.findUnique({
      where: { placementApprovalRequestId: approvalId },
    });
    if (existing) return existing;
    const approval = await tx.placementApprovalRequest.findUnique({
      where: { id: approvalId },
      include: {
        suggestedCourse: {
          select: { id: true, priceRial: true, status: true },
        },
        approvedCourse: {
          select: { id: true, priceRial: true, status: true },
        },
      },
    });
    if (!approval) throw new NotFoundError("درخواست تأیید پیدا نشد.");
    if (approval.status !== "APPROVED")
      throw new ConflictError("دوره هنوز تأیید نشده است.");
    const finalCourse = approval.approvedCourse ?? approval.suggestedCourse;
    if (!finalCourse.priceRial || finalCourse.priceRial <= 0n)
      throw new ValidationError(
        "دوره تأییدشده در حال حاضر امکان پرداخت ندارد.",
      );
    const order = await tx.paymentOrder.create({
      data: {
        userId: approval.userId,
        courseId: finalCourse.id,
        placementApprovalRequestId: approval.id,
        originalAmountRial: finalCourse.priceRial,
        payableAmountRial: finalCourse.priceRial,
      },
    });
    await tx.auditLog.create({
      data: {
        ...(actorUserId ? { actorUserId } : {}),
        ...(requestId ? { requestId } : {}),
        action: "payment.order_provisioned",
        entityType: "PaymentOrder",
        entityId: order.id,
        metadata: {
          approvalId,
          courseId: order.courseId,
          amountRial: order.originalAmountRial.toString(),
        },
      },
    });
    return order;
  });
}

export async function getOwnedPaymentOrderByApproval(
  approvalId: string,
  userId: string,
) {
  const eligible = await getPrisma().placementApprovalRequest.findFirst({
    where: { id: approvalId, userId, status: "APPROVED" },
    select: { id: true },
  });
  if (!eligible) return null;
  await ensurePaymentOrderForApproval(approvalId);
  return getPrisma().paymentOrder.findFirst({
    where: { placementApprovalRequestId: approvalId, userId },
    include: {
      course: { select: { title: true, slug: true, status: true } },
      placementApprovalRequest: { select: { status: true, approvedAt: true } },
      discountCode: { select: { code: true } },
      attempts: {
        where: { status: "VERIFIED" },
        orderBy: { verifiedAt: "desc" },
        take: 1,
        select: { refNum: true },
      },
    },
  });
}

export async function getOwnedPaymentOrder(orderId: string, userId: string) {
  const order = await getPrisma().paymentOrder.findUnique({
    where: { id: orderId },
    include: {
      user: { select: { phoneNumber: true } },
      course: { select: { title: true, slug: true, status: true } },
      placementApprovalRequest: { select: { status: true } },
    },
  });
  if (!order) throw new NotFoundError("سفارش پرداخت پیدا نشد.");
  if (order.userId !== userId)
    throw new ForbiddenError("دسترسی به این سفارش مجاز نیست.");
  return order;
}

export async function setOrderDiscount(input: {
  orderId: string;
  code: string | null;
  actorUserId: string;
  ownerUserId?: string;
  requestId?: string;
}) {
  return getPrisma().$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`payment-order:${input.orderId}`}, 0))`;
      const order = await tx.paymentOrder.findUnique({
        where: { id: input.orderId },
      });
      if (!order) throw new NotFoundError("سفارش پرداخت پیدا نشد.");
      if (input.ownerUserId && order.userId !== input.ownerUserId)
        throw new ForbiddenError("دسترسی به این سفارش مجاز نیست.");
      if (order.status === "PAID")
        throw new ConflictError("سفارش پرداخت‌شده قابل تغییر نیست.");
      const activeAttempt = await tx.paymentAttempt.findFirst({
        where: {
          orderId: order.id,
          status: { in: ["CREATED", "REDIRECT_READY"] },
          createdAt: { gt: paymentAttemptActiveAfter() },
        },
        select: { id: true },
      });
      if (activeAttempt)
        throw new ConflictError(
          "تا پایان درخواست پرداخت فعال، تغییر تخفیف ممکن نیست.",
        );
      const code = input.code ? normalizeDiscountCode(input.code) : "";
      let quote = {
        discountAmountRial: 0n,
        payableAmountRial: order.originalAmountRial,
      };
      let discount: { id: string; code: string } | null = null;
      if (code) {
        const found = await tx.discountCode.findUnique({ where: { code } });
        if (!found) throw new ValidationError("کد تخفیف معتبر نیست.");
        assertDiscountIsUsable(found);
        quote = calculateDiscount({
          originalAmountRial: order.originalAmountRial,
          type: found.type,
          value: found.value,
        });
        discount = found;
      }
      const updated = await tx.paymentOrder.update({
        where: { id: order.id },
        data: {
          ...quote,
          discountCodeId: discount?.id ?? null,
          discountCodeSnapshot: discount?.code ?? null,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: input.actorUserId,
          ...(input.requestId ? { requestId: input.requestId } : {}),
          action: "payment.discount_applied",
          entityType: "PaymentOrder",
          entityId: order.id,
          metadata: {
            discountCodeId: discount?.id ?? null,
            payableAmountRial: updated.payableAmountRial.toString(),
          },
        },
      });
      return updated;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function finalizeFreeOrder(
  orderId: string,
  userId: string,
  requestId?: string,
) {
  return getPrisma().$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`payment-order:${orderId}`}, 0))`;
      const order = await tx.paymentOrder.findUnique({
        where: { id: orderId },
      });
      if (!order) throw new NotFoundError("سفارش پرداخت پیدا نشد.");
      if (order.userId !== userId) throw new ForbiddenError();
      if (order.status === "PAID") return order;
      if (order.payableAmountRial !== 0n || !order.discountCodeId)
        throw new ConflictError("این سفارش رایگان نیست.");
      const updated = await tx.paymentOrder.update({
        where: { id: order.id },
        data: {
          status: "PAID",
          paidAt: new Date(),
          paymentSource: "FREE_DISCOUNT",
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: userId,
          ...(requestId ? { requestId } : {}),
          action: "payment.free_order_finalized",
          entityType: "PaymentOrder",
          entityId: order.id,
          metadata: { discountCodeId: order.discountCodeId },
        },
      });
      return updated;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}
