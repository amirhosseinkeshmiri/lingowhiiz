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

function normalizePlainText(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const HERO_INTRO_TARGET_LENGTH = 260;

function sentenceAwareIntro(value: string) {
  const text = normalizePlainText(value);
  if (text.length <= HERO_INTRO_TARGET_LENGTH) return text;

  const sentences = text.match(/[^.!؟]+[.!؟]+/gu) ?? [];
  if (!sentences.length) return text;

  const selected = [sentences[0]!.trim()];
  const secondSentence = sentences[1]?.trim();
  if (
    secondSentence &&
    `${selected[0]} ${secondSentence}`.length <= HERO_INTRO_TARGET_LENGTH
  ) {
    selected.push(secondSentence);
  }

  return selected.join(" ");
}

export function courseHeroIntro(
  shortDescription: string | null | undefined,
  document: CourseDescriptionDocument | null,
) {
  const shortIntro = sentenceAwareIntro(shortDescription ?? "");
  if (shortIntro) return shortIntro;
  if (!document) return "";

  const firstParagraph = document.blocks.find(
    (block) =>
      "text" in block &&
      block.type === "paragraph" &&
      normalizePlainText(block.text),
  );
  return firstParagraph && "text" in firstParagraph
    ? sentenceAwareIntro(firstParagraph.text)
    : "";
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
