"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAllPermissions } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { assertSameOriginHeaders } from "@/server/security/same-origin";
import { resolveRequestId } from "@/server/security/request-id";

export async function markCampaignContacted(id: string) {
  try {
    const actor = await requireAllPermissions(["crm.view", "crm.manage"]);
    const incoming = await headers();
    assertSameOriginHeaders(incoming);
    const submissionId = z.uuid().parse(id);
    await getPrisma().$transaction(async (tx) => {
      const { count } = await tx.campaignSubmission.updateMany({
        where: { id: submissionId, status: "NEW" },
        data: { status: "CONTACTED", statusChangedAt: new Date() },
      });
      if (count)
        await tx.auditLog.create({
          data: {
            actorUserId: actor.userId,
            action: "campaign.participant_contacted",
            entityType: "CampaignSubmission",
            entityId: submissionId,
            requestId: resolveRequestId(incoming.get("x-request-id")),
          },
        });
    });
    revalidatePath("/admin/crm", "layout");
    return { ok: true, message: "وضعیت پیگیری به‌روز شد." };
  } catch {
    return { ok: false, message: "ثبت وضعیت پیگیری انجام نشد." };
  }
}
