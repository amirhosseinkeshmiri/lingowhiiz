import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

import { verifySepTransaction } from "@/features/payments/infrastructure/sep";
import { getPrisma } from "@/server/database/prisma";

const allowedType = "application/x-www-form-urlencoded";
const failureStates = new Set([
  "CanceledByUser",
  "Failed",
  "SessionIsNull",
  "InvalidParameters",
  "MerchantIpAddressIsInvalid",
  "TokenNotFound",
  "TokenRequired",
  "TerminalNotFound",
  "MultisettlePolicyErrors",
]);

function receiptUrl(approvalId: string, result: string) {
  const url = new URL(
    `/account/course-payment/${approvalId}/receipt`,
    process.env.APP_URL ?? "http://localhost:3000",
  );
  url.searchParams.set("result", result);
  return NextResponse.redirect(url, 303);
}

export async function POST(request: NextRequest) {
  if (request.headers.get("content-type")?.split(";")[0] !== allowedType)
    return new NextResponse("Unsupported Media Type", { status: 415 });
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > 8_192)
    return new NextResponse("Payload Too Large", { status: 413 });
  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > 8_192)
    return new NextResponse("Payload Too Large", { status: 413 });
  const form = new URLSearchParams(rawBody);
  const state = String(form.get("State") ?? "").slice(0, 80);
  const resNum = String(form.get("ResNum") ?? "")
    .trim()
    .slice(0, 80);
  const refNum = String(form.get("RefNum") ?? "")
    .trim()
    .slice(0, 160);
  const amountText = String(form.get("Amount") ?? "").trim();
  if (!resNum) return new NextResponse("Invalid callback", { status: 400 });
  const prisma = getPrisma();
  const attempt = await prisma.paymentAttempt.findUnique({
    where: { resNum },
    include: { order: true },
  });
  if (!attempt) return new NextResponse("Unknown payment", { status: 404 });
  if (
    attempt.status === "VERIFIED" &&
    attempt.order.status === "PAID" &&
    attempt.refNum === refNum
  )
    return receiptUrl(attempt.order.placementApprovalRequestId, "success");
  if (state !== "OK") {
    await prisma.paymentAttempt.update({
      where: { id: attempt.id },
      data: {
        status: state === "CanceledByUser" ? "CANCELED" : "FAILED",
        gatewayState: state || "UNKNOWN",
        failureCategory: failureStates.has(state) ? state : "UNKNOWN_STATE",
        failedAt: new Date(),
      },
    });
    return receiptUrl(
      attempt.order.placementApprovalRequestId,
      state === "CanceledByUser" ? "canceled" : "failed",
    );
  }
  if (!refNum || amountText.length > 20 || !/^[1-9]\d*$/.test(amountText))
    return receiptUrl(attempt.order.placementApprovalRequestId, "invalid");
  const amount = BigInt(amountText);
  if (amount !== attempt.payableAmountRial) {
    await prisma.paymentAttempt.update({
      where: { id: attempt.id },
      data: {
        status: "FAILED",
        gatewayState: state,
        failureCategory: "AMOUNT_MISMATCH",
        failedAt: new Date(),
      },
    });
    await prisma.auditLog.create({
      data: {
        action: "payment.callback_suspicious",
        entityType: "PaymentAttempt",
        entityId: attempt.id,
        metadata: { category: "AMOUNT_MISMATCH", orderId: attempt.orderId },
      },
    });
    return receiptUrl(attempt.order.placementApprovalRequestId, "invalid");
  }
  const verification = await verifySepTransaction(refNum).catch(() => ({
    success: false,
    resultCode: "UNAVAILABLE",
  }));
  if (!verification.success) {
    await prisma.paymentAttempt.update({
      where: { id: attempt.id },
      data: {
        status: "FAILED",
        gatewayState: state,
        failureCategory: `VERIFY_${verification.resultCode}`.slice(0, 80),
        failedAt: new Date(),
      },
    });
    return receiptUrl(attempt.order.placementApprovalRequestId, "failed");
  }
  const knownReplay = await prisma.paymentAttempt.findFirst({
    where: { refNum, id: { not: attempt.id } },
    select: { id: true },
  });
  if (knownReplay) {
    await prisma.auditLog.create({
      data: {
        action: "payment.refnum_replay",
        entityType: "PaymentAttempt",
        entityId: attempt.id,
        metadata: {
          orderId: attempt.orderId,
          conflictingAttemptId: knownReplay.id,
        },
      },
    });
    return receiptUrl(attempt.order.placementApprovalRequestId, "invalid");
  }
  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`payment-order:${attempt.orderId}`}, 0))`;
        const current = await tx.paymentAttempt.findUniqueOrThrow({
          where: { id: attempt.id },
          include: { order: true },
        });
        if (current.status === "VERIFIED" && current.order.status === "PAID")
          return;
        await tx.paymentAttempt.update({
          where: { id: current.id },
          data: {
            status: "VERIFIED",
            refNum,
            gatewayState: state,
            verifiedAt: new Date(),
            failureCategory: null,
            failedAt: null,
          },
        });
        await tx.paymentOrder.update({
          where: { id: current.orderId },
          data: { status: "PAID", paidAt: new Date(), paymentSource: "SEP" },
        });
        await tx.auditLog.create({
          data: {
            action: "payment.verified",
            entityType: "PaymentAttempt",
            entityId: current.id,
            metadata: {
              orderId: current.orderId,
              amountRial: current.payableAmountRial.toString(),
              resultCode: verification.resultCode,
            },
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch {
    await prisma.auditLog
      .create({
        data: {
          action: "payment.refnum_replay",
          entityType: "PaymentAttempt",
          entityId: attempt.id,
          metadata: {
            orderId: attempt.orderId,
            category: "FINALIZATION_CONFLICT",
          },
        },
      })
      .catch(() => undefined);
    return receiptUrl(attempt.order.placementApprovalRequestId, "invalid");
  }
  return receiptUrl(attempt.order.placementApprovalRequestId, "success");
}
