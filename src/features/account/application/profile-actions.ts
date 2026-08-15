"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { getEnvironment } from "@/config/env";
import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { getPrisma } from "@/server/database/prisma";
import { ValidationError } from "@/server/errors/app-error";
import { normalizeError } from "@/server/errors/normalize-error";
import { resolveRequestId } from "@/server/security/request-id";

import { learnerProfileSchema } from "../domain/profile";

export type ProfileActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
};

export const initialProfileActionState: ProfileActionState = {
  ok: false,
  message: "",
};

export async function updateLearnerProfileAction(
  _previous: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  try {
    const user = await requireAuthenticatedUser("/account/profile");
    const incoming = await headers();
    const origin = incoming.get("origin");
    if (origin && new URL(origin).origin !== getEnvironment().appUrl.origin)
      throw new ValidationError("مبدأ درخواست معتبر نیست.");
    const parsed = learnerProfileSchema.safeParse({
      displayName: formData.get("displayName"),
    });
    if (!parsed.success)
      return {
        ok: false,
        message: "نام نمایشی را بررسی کنید.",
        fieldErrors: Object.fromEntries(
          Object.entries(parsed.error.flatten().fieldErrors).map(
            ([key, messages]) => [key, messages?.[0] ?? "مقدار معتبر نیست."],
          ),
        ),
      };
    await getPrisma().$transaction(async (transaction) => {
      const profile = await transaction.userProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, displayName: parsed.data.displayName },
        update: { displayName: parsed.data.displayName },
        select: { id: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: user.id,
          action: "account.profile_updated",
          entityType: "UserProfile",
          entityId: profile.id,
          requestId: resolveRequestId(incoming.get("x-request-id")),
          metadata: { fields: ["displayName"] },
        },
      });
    });
    revalidatePath("/account");
    revalidatePath("/account/profile");
    return { ok: true, message: "نام نمایشی ذخیره شد." };
  } catch (error) {
    const normalized = normalizeError(error);
    return {
      ok: false,
      message: normalized.expose
        ? normalized.message
        : "ذخیره اطلاعات حساب انجام نشد.",
    };
  }
}
