import { z } from "zod";

import { slugSchema } from "@/features/catalog/domain/validation";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null);
const optionalPositiveInteger = z
  .union([z.literal(""), z.coerce.number().int().positive()])
  .transform((value) => (value === "" ? null : value));
const optionalNonNegativeInteger = z
  .union([z.literal(""), z.coerce.number().int().nonnegative()])
  .transform((value) => (value === "" ? null : value));

export const placementTestInputSchema = z
  .object({
    key: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: z.string().trim().min(2).max(180),
    slug: slugSchema,
    shortDescription: optionalText(420),
    fullDescription: optionalText(10_000),
    instructions: optionalText(10_000),
    language: z.string().trim().min(2).max(20),
    timeLimitMinutes: optionalPositiveInteger,
    attemptLimit: optionalPositiveInteger,
    retakeCooldownHours: optionalNonNegativeInteger,
    randomizeQuestions: z.boolean(),
    randomizeOptions: z.boolean(),
    showProgress: z.boolean(),
    allowPreviousNavigation: z.boolean(),
    requireAuthentication: z.boolean(),
    speakingReviewMode: z.boolean(),
    writingReviewMode: z.boolean(),
    activeFrom: z.union([z.literal(""), z.coerce.date()]),
    activeUntil: z.union([z.literal(""), z.coerce.date()]),
    seoTitle: optionalText(180),
    seoDescription: optionalText(320),
    levelRules: z
      .array(
        z.object({
          key: z
            .string()
            .min(1)
            .max(80)
            .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
          title: z.string().min(1).max(160),
          minimumScore: z.number().int().nonnegative(),
          maximumScore: z.number().int().nonnegative(),
          description: z.string().max(2_000),
          recommendationText: z.string().max(2_000),
          courseIds: z.array(z.string().uuid()).max(20),
        }),
      )
      .max(30),
  })
  .superRefine((value, context) => {
    if (
      value.activeFrom !== "" &&
      value.activeUntil !== "" &&
      value.activeUntil <= value.activeFrom
    )
      context.addIssue({
        code: "custom",
        path: ["activeUntil"],
        message: "پایان دسترسی باید بعد از شروع باشد.",
      });
  });

export type PlacementTestInput = z.infer<typeof placementTestInputSchema>;

export const difficultyValues = [
  "BEGINNER",
  "ELEMENTARY",
  "PRE_INTERMEDIATE",
  "INTERMEDIATE",
  "UPPER_INTERMEDIATE",
  "ADVANCED",
] as const;

export const placementQuestionInputSchema = z.object({
  prompt: z.string().trim().min(2).max(10_000),
  supportingText: optionalText(10_000),
  mediaId: z
    .union([z.literal(""), z.string().uuid()])
    .optional()
    .transform((value) => (!value ? null : value)),
  skillCategoryId: z.string().uuid(),
  difficulty: z.enum(difficultyValues),
  scoreWeight: z.coerce.number().int().positive().max(10_000),
  explanation: optionalText(10_000),
  options: z
    .array(z.string().trim().min(1).max(2_000))
    .length(4, "هر سؤال باید دقیقاً چهار گزینه داشته باشد."),
  correctIndex: z.coerce.number().int().min(0).max(3),
});

export type PlacementQuestionInput = z.infer<
  typeof placementQuestionInputSchema
>;

export class LevelRuleParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LevelRuleParseError";
  }
}

export function parseLevelRuleLines(value: FormDataEntryValue | null) {
  return String(value ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [
        key = "",
        title = "",
        minimumScore = "",
        maximumScore = "",
        description = "",
        recommendationText = "",
        courseIds = "",
      ] = line.split("|").map((part) => part.trim());
      if (!/^\d+$/.test(minimumScore) || !/^\d+$/.test(maximumScore))
        throw new LevelRuleParseError(
          `بازه امتیاز در خط ${index + 1} معتبر نیست؛ حداقل و حداکثر باید عدد صحیح صفر یا بیشتر باشند.`,
        );
      return {
        key,
        title,
        minimumScore: Number(minimumScore),
        maximumScore: Number(maximumScore),
        description,
        recommendationText,
        courseIds: courseIds
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean),
      };
    });
}

export function validateLevelCoverage(
  rules: readonly { minimumScore: number; maximumScore: number }[],
  maximumScore: number,
) {
  if (maximumScore <= 0) return ["مجموع امتیاز آزمون باید مثبت باشد."];
  if (!rules.length) return ["حداقل یک سطح نتیجه لازم است."];
  const errors: string[] = [];
  const sorted = [...rules].sort(
    (a, b) =>
      a.minimumScore - b.minimumScore || a.maximumScore - b.maximumScore,
  );
  let expected = 0;
  for (const rule of sorted) {
    if (rule.minimumScore > rule.maximumScore)
      errors.push("حداقل امتیاز یک سطح از حداکثر آن بیشتر است.");
    if (rule.minimumScore < expected)
      errors.push("بازه‌های سطح هم‌پوشانی دارند.");
    if (rule.minimumScore > expected)
      errors.push("بین بازه‌های سطح فاصله وجود دارد.");
    expected = Math.max(expected, rule.maximumScore + 1);
  }
  if (expected !== maximumScore + 1)
    errors.push("بازه‌های سطح باید از صفر تا حداکثر امتیاز را پوشش دهند.");
  return [...new Set(errors)];
}

export const placementAttemptFilterSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  q: z.string().trim().max(100).catch(""),
  testId: z.string().uuid().or(z.literal("")).catch(""),
  version: z.coerce.number().int().positive().or(z.literal("")).catch(""),
  status: z
    .enum([
      "",
      "STARTED",
      "IN_PROGRESS",
      "SUBMITTED",
      "REVIEW_PENDING",
      "COMPLETED",
      "EXPIRED",
      "ABANDONED",
    ])
    .catch(""),
  reviewStatus: z
    .enum([
      "",
      "NOT_REQUIRED",
      "PENDING",
      "IN_REVIEW",
      "REVIEWED",
      "FOLLOW_UP_REQUIRED",
    ])
    .catch(""),
  level: z.string().trim().max(80).catch(""),
  dateFrom: z.string().trim().max(10).catch(""),
  dateTo: z.string().trim().max(10).catch(""),
  sort: z.enum(["newest", "oldest", "score_high"]).catch("newest"),
});

export const placementTestFilterSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  q: z.string().trim().max(100).catch(""),
  status: z.enum(["", "DRAFT", "PUBLISHED", "INACTIVE", "ARCHIVED"]).catch(""),
  language: z.string().trim().max(20).catch(""),
  sort: z.enum(["newest", "oldest", "title"]).catch("newest"),
});
