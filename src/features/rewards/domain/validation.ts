import { z } from "zod";

const optionalText = (maximum: number) =>
  z
    .string()
    .trim()
    .max(maximum)
    .transform((value) => value || null);

export const rewardWheelInputSchema = z
  .object({
    id: z.union([z.literal(""), z.string().uuid()]),
    internalName: z.string().trim().min(2).max(160),
    title: z.string().trim().min(2).max(180),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(120)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    publicDescription: z.string().trim().min(10).max(500),
    ctaLabel: z.string().trim().min(2).max(80),
    resultHelpText: optionalText(500),
    spinPolicy: z.literal("ONCE_PER_USER"),
    startsAt: z.string().trim(),
    endsAt: z.string().trim(),
    isActive: z.boolean(),
    intent: z.enum(["save", "publish", "unpublish", "archive"]),
  })
  .transform((input, context) => {
    const startsAt = input.startsAt ? new Date(input.startsAt) : null;
    const endsAt = input.endsAt ? new Date(input.endsAt) : null;
    if (startsAt && Number.isNaN(startsAt.getTime()))
      context.addIssue({
        code: "custom",
        path: ["startsAt"],
        message: "نامعتبر",
      });
    if (endsAt && Number.isNaN(endsAt.getTime()))
      context.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "نامعتبر",
      });
    if (startsAt && endsAt && endsAt <= startsAt)
      context.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "باید پس از شروع باشد",
      });
    return { ...input, startsAt, endsAt };
  });

export const rewardPrizeInputSchema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]),
  internalName: z.string().trim().min(2).max(160),
  publicTitle: z.string().trim().min(2).max(120),
  shortDescription: optionalText(500),
  type: z.enum([
    "DISCOUNT_PERCENT",
    "DISCOUNT_FIXED",
    "FREE_CONSULTATION",
    "CUSTOM",
    "NONE",
  ]),
  isActive: z.boolean(),
  value: z.union([z.literal(""), z.coerce.number().min(0).max(1_000_000_000)]),
  unit: optionalText(40),
  stock: z.union([
    z.literal(""),
    z.coerce.number().int().min(0).max(1_000_000),
  ]),
  expiresAfterDays: z.union([
    z.literal(""),
    z.coerce.number().int().min(1).max(3650),
  ]),
});

export const rewardSegmentInputSchema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]),
  wheelId: z.string().uuid(),
  prizeId: z.string().uuid(),
  label: z.string().trim().min(1).max(40),
  icon: optionalText(12),
  weight: z.coerce.number().positive().max(1_000_000),
  sortOrder: z.coerce.number().int().min(0).max(11),
  isActive: z.boolean(),
});
