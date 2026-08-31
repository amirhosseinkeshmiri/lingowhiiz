import { z } from "zod";

import { validateCompleteCourseCoverage } from "./v2";

const placementV2DraftQuestionSchema = z.object({
  id: z.string().uuid().optional(),
  prompt: z.string().trim().max(10_000),
  options: z
    .array(z.string().trim().max(2_000))
    .length(4, "هر سؤال باید دقیقاً چهار گزینه داشته باشد."),
  correctIndex: z.number().int().min(0).max(3),
});

export const placementV2DraftInputSchema = z.object({
  title: z.string().trim().max(180),
  maximumScore: z.preprocess(
    (value) => (String(value ?? "").trim() ? value : null),
    z.coerce.number().int().positive().max(1_000_000).nullable(),
  ),
  courses: z.array(
    z.object({
      courseId: z.union([z.literal(""), z.string().uuid()]),
      scoreMin: z.number().int().nonnegative(),
      scoreMax: z.number().int().nonnegative(),
    }),
  ),
  questions: z.array(placementV2DraftQuestionSchema),
});

export const placementV2InputSchema = placementV2DraftInputSchema.superRefine(
  (value, context) => {
    if (value.title.length < 2)
      context.addIssue({
        code: "custom",
        path: ["title"],
        message: "عنوان آزمون لازم است.",
      });
    if (value.maximumScore === null)
      context.addIssue({
        code: "custom",
        path: ["maximumScore"],
        message: "حداکثر امتیاز باید عدد صحیح مثبت باشد.",
      });
    value.questions.forEach((question, questionIndex) => {
      if (!question.prompt)
        context.addIssue({
          code: "custom",
          path: ["questions", questionIndex, "prompt"],
          message: "متن سؤال لازم است.",
        });
      question.options.forEach((option, optionIndex) => {
        if (!option)
          context.addIssue({
            code: "custom",
            path: ["questions", questionIndex, "options", optionIndex],
            message: "متن هر چهار گزینه لازم است.",
          });
      });
    });
    if (value.courses.some(({ courseId }) => !courseId))
      context.addIssue({
        code: "custom",
        path: ["courses"],
        message: "برای هر بازه یک دوره انتخاب کنید.",
      });
    for (const message of validateCompleteCourseCoverage(
      value.courses,
      value.maximumScore ?? 0,
    ))
      context.addIssue({ code: "custom", path: ["courses"], message });
  },
);

export type PlacementV2Input = z.infer<typeof placementV2InputSchema>;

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
