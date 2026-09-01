import { z } from "zod";

const inlineStyleSchema = z.object({
  bold: z.boolean().default(false),
  size: z.enum(["small", "normal", "large"]).default("normal"),
});

const textBlockSchema = inlineStyleSchema.extend({
  id: z.string().min(1).max(80),
  type: z.enum(["paragraph", "heading"]),
  text: z.string().trim().min(1).max(4_000),
});

const listBlockSchema = inlineStyleSchema.extend({
  id: z.string().min(1).max(80),
  type: z.enum(["bulletList", "orderedList"]),
  items: z.array(z.string().trim().min(1).max(1_000)).min(1).max(50),
});

export const courseDescriptionDocumentSchema = z
  .object({
    version: z.literal(1),
    blocks: z
      .array(z.discriminatedUnion("type", [textBlockSchema, listBlockSchema]))
      .min(1, "توضیحات دوره لازم است.")
      .max(100),
  })
  .superRefine((document, context) => {
    if (JSON.stringify(document).length > 50_000)
      context.addIssue({
        code: "custom",
        message: "حجم توضیحات دوره بیش از حد مجاز است.",
      });
  });

export type CourseDescriptionDocument = z.infer<
  typeof courseDescriptionDocumentSchema
>;

const COURSE_CARD_SUMMARY_MAX_LENGTH = 160;

function normalizePlainText(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeFallbackText(value: string | null | undefined) {
  const candidate = value?.trim() ?? "";
  if (/^[{[]/.test(candidate)) return courseDescriptionPlainText(candidate);
  return normalizePlainText(candidate);
}

export function parseCourseDescriptionDocument(value: unknown) {
  const decoded =
    typeof value === "string"
      ? (() => {
          try {
            return JSON.parse(value) as unknown;
          } catch {
            return null;
          }
        })()
      : value;
  return courseDescriptionDocumentSchema.parse(decoded);
}

export function courseDescriptionPlainText(value: unknown) {
  const result = courseDescriptionDocumentSchema.safeParse(
    typeof value === "string"
      ? (() => {
          try {
            return JSON.parse(value) as unknown;
          } catch {
            return null;
          }
        })()
      : value,
  );
  if (!result.success) return "";

  return normalizePlainText(
    result.data.blocks
      .flatMap((block) => ("items" in block ? block.items : [block.text]))
      .join(" "),
  );
}

function truncateAtWordBoundary(value: string, maxLength: number) {
  if (value.length <= maxLength) return value;

  const candidate = value.slice(0, maxLength + 1);
  const finalSpace = candidate.lastIndexOf(" ");
  const boundary = finalSpace > 0 ? finalSpace : maxLength;
  return `${candidate.slice(0, boundary).trimEnd()}…`;
}

export function courseCardSummary({
  shortDescription,
  descriptionDocument,
  fullDescription,
  maxLength = COURSE_CARD_SUMMARY_MAX_LENGTH,
}: {
  shortDescription?: string | null;
  descriptionDocument?: unknown;
  fullDescription?: string | null;
  maxLength?: number;
}) {
  const summarySource =
    normalizeFallbackText(shortDescription) ||
    courseDescriptionPlainText(descriptionDocument) ||
    normalizeFallbackText(fullDescription);

  return truncateAtWordBoundary(summarySource, maxLength);
}

export function legacyDescriptionDocument(
  description: string | null | undefined,
): CourseDescriptionDocument {
  return {
    version: 1,
    blocks: [
      {
        id: "legacy-description",
        type: "paragraph",
        text: description?.trim() || "توضیحات دوره",
        bold: false,
        size: "normal",
      },
    ],
  };
}
