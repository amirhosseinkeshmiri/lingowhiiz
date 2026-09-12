import { randomUUID } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireApiUser } from "@/features/auth/application/session";
import { rateLimiter } from "@/features/auth/infrastructure/rate-limit";
import {
  assertJsonRequest,
  assertSameOrigin,
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";
import {
  finalizeFreeOrder,
  getOwnedPaymentOrder,
} from "@/features/payments/application/orders";
import { paymentAttemptActiveAfter } from "@/features/payments/domain/payment-attempt";
import { requestSepToken } from "@/features/payments/infrastructure/sep";
import { getPrisma } from "@/server/database/prisma";
import { ConflictError, ValidationError } from "@/server/errors/app-error";
import { normalizeError } from "@/server/errors/normalize-error";
import { createLogger } from "@/server/logging/logger";

const schema = z.object({ orderId: z.string().uuid() }).strict();
const logger = createLogger();

export async function POST(request: NextRequest) {
  const requestId = requestIdFor(request);
  try {
    assertSameOrigin(request);
    assertJsonRequest(request);
    const session = await requireApiUser();
    await rateLimiter.consume(`payment-initiate:${session.user.id}`, 5, 60);
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > 2_048)
      throw new ValidationError("بدنه درخواست بیش از حد مجاز است.");
    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      throw new ValidationError("بدنه درخواست معتبر نیست.");
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new ValidationError("شناسه سفارش معتبر نیست.");
    const order = await getOwnedPaymentOrder(
      parsed.data.orderId,
      session.user.id,
    );
    if (order.status === "PAID")
      return NextResponse.json(
        {
          receiptUrl: `/account/course-payment/${order.placementApprovalRequestId}/receipt`,
        },
        { headers: privateHeaders },
      );
    if (
      order.placementApprovalRequest.status !== "APPROVED" ||
      order.course.status !== "PUBLISHED"
    )
      throw new ConflictError("این سفارش امکان پرداخت ندارد.");
    if (order.payableAmountRial === 0n) {
      await finalizeFreeOrder(order.id, session.user.id, requestId);
      return NextResponse.json(
        {
          receiptUrl: `/account/course-payment/${order.placementApprovalRequestId}/receipt`,
        },
        { headers: privateHeaders },
      );
    }
    if (order.payableAmountRial < 0n)
      throw new ConflictError("مبلغ سفارش معتبر نیست.");
    const prisma = getPrisma();
    const attempt = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`payment-order:${order.id}`}, 0))`;
      const fresh = await tx.paymentOrder.findUniqueOrThrow({
        where: { id: order.id },
      });
      if (fresh.status === "PAID")
        throw new ConflictError("این سفارش قبلاً پرداخت شده است.");
      const active = await tx.paymentAttempt.findFirst({
        where: {
          orderId: order.id,
          status: { in: ["CREATED", "REDIRECT_READY"] },
          createdAt: { gt: paymentAttemptActiveAfter() },
        },
      });
      if (active)
        throw new ConflictError(
          "یک درخواست پرداخت فعال است؛ کمی بعد دوباره تلاش کنید.",
        );
      const id = randomUUID();
      const created = await tx.paymentAttempt.create({
        data: {
          id,
          resNum: id,
          orderId: fresh.id,
          originalAmountRial: fresh.originalAmountRial,
          discountAmountRial: fresh.discountAmountRial,
          payableAmountRial: fresh.payableAmountRial,
          discountCodeId: fresh.discountCodeId,
          discountCodeSnapshot: fresh.discountCodeSnapshot,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          requestId,
          action: "payment.initiated",
          entityType: "PaymentAttempt",
          entityId: created.id,
          metadata: {
            orderId: fresh.id,
            amountRial: fresh.payableAmountRial.toString(),
            provider: "SEP",
          },
        },
      });
      return created;
    });
    try {
      const gateway = await requestSepToken({
        amountRial: attempt.payableAmountRial,
        resNum: attempt.resNum,
        phoneNumber: order.user.phoneNumber,
      });
      await prisma.paymentAttempt.update({
        where: { id: attempt.id },
        data: { status: "REDIRECT_READY" },
      });
      return NextResponse.json(gateway, { headers: privateHeaders });
    } catch (error) {
      await prisma.paymentAttempt
        .update({
          where: { id: attempt.id },
          data: {
            status: "FAILED",
            failureCategory: "TOKEN_REQUEST",
            failedAt: new Date(),
          },
        })
        .catch(() => undefined);
      await prisma.auditLog
        .create({
          data: {
            actorUserId: session.user.id,
            requestId,
            action: "payment.failed",
            entityType: "PaymentAttempt",
            entityId: attempt.id,
            metadata: { orderId: order.id, category: "TOKEN_REQUEST" },
          },
        })
        .catch(() => undefined);
      throw error;
    }
  } catch (error) {
    const normalized = normalizeError(error);
    logger[normalized.statusCode >= 500 ? "error" : "warn"](
      "payment_initiation_failed",
      {
        requestId,
        route: "/api/payments/sep/initiate",
        status: normalized.statusCode,
        errorCode: normalized.code,
      },
    );
    return authErrorResponse(error, requestId);
  }
}
