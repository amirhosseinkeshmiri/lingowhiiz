"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { requireAllPermissions } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import { NotFoundError, ValidationError } from "@/server/errors/app-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";
import { interactionInput, userIdSchema } from "./domain";
import { contactScope } from "./queries";

export async function addInteraction(
  userId: string,
  _state: { ok: boolean; message: string },
  form: FormData,
) {
  try {
    const actor = await requireAllPermissions(["crm.view", "crm.manage"]);
    const incoming = await headers();
    assertSameOriginHeaders(incoming);
    const requestId = resolveRequestId(incoming.get("x-request-id"));
    if (!userIdSchema.safeParse(userId).success) throw new NotFoundError();
    const input = interactionInput.safeParse({
      occurredAt: form.get("occurredAt"),
      type: form.get("type"),
      subject: form.get("subject") ?? "",
      description: form.get("description"),
      followUpAt: form.get("followUpAt") ?? "",
    });
    if (!input.success)
      throw new ValidationError("نوع، تاریخ و توضیحات ارتباط را بررسی کنید.");
    await getPrisma().$transaction(async (tx) => {
      const user = await tx.user.findFirst({
        where: { ...contactScope, id: userId },
        select: { id: true },
      });
      if (!user) throw new NotFoundError("مخاطب یافت نشد.");
      const record = await tx.crmInteraction.create({
        data: { ...input.data, userId: user.id, createdById: actor.userId },
        select: { id: true },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          action: "crm.interaction_added",
          entityType: "CrmInteraction",
          entityId: record.id,
          requestId,
        },
      });
    });
    revalidatePath("/admin/crm");
    revalidatePath(`/admin/crm/${userId}`);
    return { ok: true, message: "ارتباط ثبت شد." };
  } catch (error) {
    return {
      ok: false,
      message: actionErrorMessage(error, "ثبت ارتباط انجام نشد."),
    };
  }
}
