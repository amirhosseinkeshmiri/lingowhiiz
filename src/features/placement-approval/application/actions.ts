"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requirePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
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
        status: true,
        suggestedCourseId: true,
        placementAttemptId: true,
      },
    });
    if (current.status === "APPROVED") return current;
    const updated = await tx.placementApprovalRequest.update({
      where: { id: current.id },
      data: {
        status: "APPROVED",
        approvedAt: new Date(),
        approvedByUserId: actor.userId,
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
          from: current.status,
          to: "APPROVED",
          courseId: current.suggestedCourseId,
          attemptId: current.placementAttemptId,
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
