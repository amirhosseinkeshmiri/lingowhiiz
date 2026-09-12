"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import { requirePermission } from "@/features/authorization/application/guards";
import {
  isPermissionKey,
  type PermissionKey,
} from "@/features/authorization/domain/permissions";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import { ValidationError } from "@/server/errors/app-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";
import { updateManagedUserAccess } from "../infrastructure/access-management";

export type AccessActionState = { ok: boolean; message: string };

const accessInputSchema = z.object({
  userId: z.string().uuid(),
  adminEnabled: z.boolean(),
});

export async function saveUserAccessAction(
  _state: AccessActionState,
  form: FormData,
): Promise<AccessActionState> {
  try {
    const actor = await requirePermission("roles.manage");
    const incoming = await headers();
    assertSameOriginHeaders(incoming);
    const input = accessInputSchema.parse({
      userId: form.get("userId"),
      adminEnabled: form.get("adminEnabled") === "on",
    });
    const rawPermissions = form
      .getAll("permissions")
      .filter((value): value is string => typeof value === "string");
    if (!rawPermissions.every(isPermissionKey))
      throw new ValidationError("یک یا چند دسترسی انتخاب‌شده معتبر نیست.");
    const permissions = [...new Set(rawPermissions)] as PermissionKey[];
    const requestId = resolveRequestId(incoming.get("x-request-id"));
    await getPrisma().$transaction((tx) =>
      updateManagedUserAccess(tx, {
        actorUserId: actor.userId,
        targetUserId: input.userId,
        adminEnabled: input.adminEnabled,
        permissions,
        requestId,
      }),
    );
    revalidatePath("/admin/access");
    revalidatePath("/admin/users");
    return {
      ok: true,
      message: "دسترسی‌ها با موفقیت به‌روزرسانی شد.",
    };
  } catch (error) {
    return {
      ok: false,
      message: actionErrorMessage(error, "به‌روزرسانی دسترسی‌ها انجام نشد."),
    };
  }
}
