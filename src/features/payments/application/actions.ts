"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { requirePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import { ValidationError } from "@/server/errors/app-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";

import { normalizeDiscountCode } from "../domain/discount";
import { setOrderDiscount } from "./orders";

export type PaymentActionState = { ok: boolean; message: string };
const initialFailure = (
  error: unknown,
  fallback: string,
): PaymentActionState => ({
  ok: false,
  message: actionErrorMessage(error, fallback),
});

async function requestContext() {
  const incoming = await headers();
  assertSameOriginHeaders(incoming);
  return resolveRequestId(incoming.get("x-request-id"));
}

export async function applyLearnerDiscountAction(
  _state: PaymentActionState,
  form: FormData,
): Promise<PaymentActionState> {
  try {
    const orderId = z.string().uuid().parse(form.get("orderId"));
    const user = await requireAuthenticatedUser("/account");
    const requestId = await requestContext();
    await setOrderDiscount({
      orderId,
      code: String(form.get("code") ?? "") || null,
      actorUserId: user.id,
      ownerUserId: user.id,
      requestId,
    });
    revalidatePath("/account");
    return { ok: true, message: "مبلغ سفارش به‌روز شد." };
  } catch (error) {
    return initialFailure(error, "اعمال کد تخفیف انجام نشد.");
  }
}

export async function applyAdminDiscountAction(
  _state: PaymentActionState,
  form: FormData,
): Promise<PaymentActionState> {
  try {
    const actor = await requirePermission("discount_codes.edit");
    const orderId = z.string().uuid().parse(form.get("orderId"));
    const requestId = await requestContext();
    await setOrderDiscount({
      orderId,
      code: String(form.get("code") ?? "") || null,
      actorUserId: actor.userId,
      requestId,
    });
    revalidatePath(
      `/admin/placement-requests/${String(form.get("approvalId") ?? "")}`,
    );
    return { ok: true, message: "تخفیف سفارش به‌روز شد." };
  } catch (error) {
    return initialFailure(error, "اعمال تخفیف انجام نشد.");
  }
}

const discountSchema = z.object({
  id: z.string().uuid().or(z.literal("")),
  code: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[A-Za-z0-9_-]+$/),
  type: z.enum(["PERCENT", "FIXED_RIAL"]),
  value: z.coerce.bigint().positive(),
  startsAt: z.string(),
  expiresAt: z.string(),
  isActive: z.boolean(),
});

export async function saveDiscountCodeAction(
  _state: PaymentActionState,
  form: FormData,
): Promise<PaymentActionState> {
  try {
    const actor = await requirePermission("discount_codes.edit");
    const requestId = await requestContext();
    const input = discountSchema.parse({
      id: String(form.get("id") ?? ""),
      code: form.get("code"),
      type: form.get("type"),
      value: form.get("value"),
      startsAt: String(form.get("startsAt") ?? ""),
      expiresAt: String(form.get("expiresAt") ?? ""),
      isActive: form.get("isActive") === "on",
    });
    if (input.type === "PERCENT" && input.value > 100n)
      throw new ValidationError("درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.");
    const startsAt = input.startsAt ? new Date(input.startsAt) : null;
    const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
    if (
      (startsAt && Number.isNaN(startsAt.valueOf())) ||
      (expiresAt && Number.isNaN(expiresAt.valueOf())) ||
      (startsAt && expiresAt && startsAt >= expiresAt)
    )
      throw new ValidationError("بازه زمانی کد تخفیف معتبر نیست.");
    const prisma = getPrisma();
    const saved = input.id
      ? await prisma.discountCode.update({
          where: { id: input.id },
          data: {
            code: normalizeDiscountCode(input.code),
            type: input.type,
            value: input.value,
            startsAt,
            expiresAt,
            isActive: input.isActive,
          },
        })
      : await prisma.discountCode.create({
          data: {
            code: normalizeDiscountCode(input.code),
            type: input.type,
            value: input.value,
            startsAt,
            expiresAt,
            isActive: input.isActive,
          },
        });
    await prisma.auditLog.create({
      data: {
        actorUserId: actor.userId,
        requestId,
        action: input.id ? "discount_code.updated" : "discount_code.created",
        entityType: "DiscountCode",
        entityId: saved.id,
        metadata: { type: saved.type, isActive: saved.isActive },
      },
    });
    revalidatePath("/admin/discount-codes");
    return { ok: true, message: "کد تخفیف ذخیره شد." };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    )
      return { ok: false, message: "این کد تخفیف قبلاً ثبت شده است." };
    return initialFailure(error, "ذخیره کد تخفیف انجام نشد.");
  }
}
