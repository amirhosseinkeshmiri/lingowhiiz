"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { getPrisma } from "@/server/database/prisma";
import { normalizeError } from "@/server/errors/normalize-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";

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
    assertSameOriginHeaders(incoming);
    const parsed = learnerProfileSchema.safeParse({
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
    });
    if (!parsed.success)
      return {
        ok: false,
        message: "نام و نام خانوادگی را بررسی کنید.",
        fieldErrors: Object.fromEntries(
          Object.entries(parsed.error.flatten().fieldErrors).map(
            ([key, messages]) => [key, messages?.[0] ?? "مقدار معتبر نیست."],
          ),
        ),
      };
    await getPrisma().$transaction(async (transaction) => {
      const profile = await transaction.userProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
        },
        update: {
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
        },
        select: { id: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: user.id,
          action: "account.profile_updated",
          entityType: "UserProfile",
          entityId: profile.id,
          requestId: resolveRequestId(incoming.get("x-request-id")),
          metadata: { fields: ["firstName", "lastName"] },
        },
      });
    });
    revalidatePath("/account");
    revalidatePath("/account/profile");
    revalidatePath("/", "layout");
    return { ok: true, message: "اطلاعات حساب ذخیره شد." };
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
