import type { DiscountType } from "@prisma/client";

import { ValidationError } from "@/server/errors/app-error";

export function normalizeDiscountCode(value: string) {
  return value.trim().toUpperCase();
}

export function calculateDiscount(input: {
  originalAmountRial: bigint;
  type: DiscountType;
  value: bigint;
}) {
  if (input.originalAmountRial <= 0n)
    throw new ValidationError("مبلغ دوره معتبر نیست.");
  if (input.value <= 0n)
    throw new ValidationError("مقدار تخفیف باید بیشتر از صفر باشد.");
  if (input.type === "PERCENT" && input.value > 100n)
    throw new ValidationError("درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.");
  // Percentage discounts round down to the nearest Rial deterministically.
  const calculated =
    input.type === "PERCENT"
      ? (input.originalAmountRial * input.value) / 100n
      : input.value;
  const discountAmountRial =
    calculated > input.originalAmountRial
      ? input.originalAmountRial
      : calculated;
  return {
    discountAmountRial,
    payableAmountRial: input.originalAmountRial - discountAmountRial,
  };
}

export function assertDiscountIsUsable(
  discount: {
    isActive: boolean;
    startsAt: Date | null;
    expiresAt: Date | null;
  },
  now = new Date(),
) {
  if (!discount.isActive) throw new ValidationError("کد تخفیف غیرفعال است.");
  if (discount.startsAt && discount.startsAt > now)
    throw new ValidationError("زمان استفاده از این کد هنوز شروع نشده است.");
  if (discount.expiresAt && discount.expiresAt <= now)
    throw new ValidationError("اعتبار این کد به پایان رسیده است.");
}
