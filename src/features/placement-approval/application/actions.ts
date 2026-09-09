"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requirePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { ValidationError } from "@/server/errors/app-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";

const inputSchema = z.object({ requestId: z.string().uuid() });

export async function approvePlacementRequestAction(formData: FormData) {
  const actor = await requirePermission("placement_requests.approve");
  const incoming = await headers();
  assertSameOriginHeaders(incoming);
  const input = inputSchema.parse(Object.fromEntries(formData));
  const requestId = resolveRequestId(incoming.get("x-request-id"));
  const approval = await getPrisma().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.requestId}, 0))`;
    const current = await tx.placementApprovalRequest.findUniqueOrThrow({
      where: { id: input.requestId },
      select: {
        id: true,
        userId: true,
        status: true,
        suggestedCourseId: true,
        placementAttemptId: true,
        suggestedCourse: { select: { priceRial: true, status: true } },
      },
    });
    if (
      !current.suggestedCourse.priceRial ||
      current.suggestedCourse.priceRial <= 0n
    )
      throw new ValidationError("برای دوره پیشنهادی قیمت معتبر ثبت نشده است.");
    const updated =
      current.status === "APPROVED"
        ? current
        : await tx.placementApprovalRequest.update({
            where: { id: current.id },
            data: {
              status: "APPROVED",
              approvedAt: new Date(),
              approvedByUserId: actor.userId,
            },
          });
    if (current.status !== "APPROVED") {
      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId,
          action: "placement.approval_approved",
          entityType: "PlacementApprovalRequest",
          entityId: current.id,
          metadata: {
            from: current.status,
            to: "APPROVED",
            courseId: current.suggestedCourseId,
            attemptId: current.placementAttemptId,
          },
        },
      });
    }
    const existingOrder = await tx.paymentOrder.findUnique({
      where: { placementApprovalRequestId: current.id },
      select: { id: true },
    });
    const order = await tx.paymentOrder.upsert({
      where: { placementApprovalRequestId: current.id },
      update: {},
      create: {
        userId: current.userId,
        courseId: current.suggestedCourseId,
        placementApprovalRequestId: current.id,
        originalAmountRial: current.suggestedCourse.priceRial,
        payableAmountRial: current.suggestedCourse.priceRial,
      },
    });
    if (!existingOrder)
      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId,
          action: "payment.order_provisioned",
          entityType: "PaymentOrder",
          entityId: order.id,
          metadata: {
            approvalId: current.id,
            courseId: current.suggestedCourseId,
            amountRial: current.suggestedCourse.priceRial.toString(),
          },
        },
      });
    return updated;
  });
  revalidatePath("/admin/placement-requests");
  revalidatePath(`/admin/placement-requests/${approval.id}`);
  revalidatePath("/account");
  revalidatePath(`/placement-test/results/${approval.placementAttemptId}`);
  revalidatePath(`/account/course-payment/${approval.id}`);
}
