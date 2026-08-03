import { describe, expect, it } from "vitest";

import { containsCorrectAnswerField, toLearnerPreview } from "./learner-dto";
import {
  placementQuestionInputSchema,
  validateLevelCoverage,
} from "./validation";

describe("placement authoring integrity", () => {
  const question = {
    prompt: "کدام پاسخ درست است؟",
    supportingText: "",
    skillCategoryId: "00000000-0000-4000-8000-000000000001",
    difficulty: "BEGINNER",
    scoreWeight: 2,
    explanation: "",
    options: ["یک", "دو", "سه", "چهار"],
    correctIndex: 1,
  } as const;

  it("requires exactly four non-empty options and a positive score", () => {
    expect(placementQuestionInputSchema.safeParse(question).success).toBe(true);
    expect(
      placementQuestionInputSchema.safeParse({
        ...question,
        options: ["یک", "دو", "سه"],
      }).success,
    ).toBe(false);
    expect(
      placementQuestionInputSchema.safeParse({ ...question, scoreWeight: 0 })
        .success,
    ).toBe(false);
  });

  it("rejects threshold gaps, overlaps, and incomplete ranges", () => {
    expect(
      validateLevelCoverage(
        [
          { minimumScore: 0, maximumScore: 4 },
          { minimumScore: 5, maximumScore: 10 },
        ],
        10,
      ),
    ).toEqual([]);
    expect(
      validateLevelCoverage(
        [
          { minimumScore: 0, maximumScore: 4 },
          { minimumScore: 6, maximumScore: 10 },
        ],
        10,
      ),
    ).toContain("بین بازه‌های سطح فاصله وجود دارد.");
    expect(
      validateLevelCoverage(
        [
          { minimumScore: 0, maximumScore: 6 },
          { minimumScore: 6, maximumScore: 10 },
        ],
        10,
      ),
    ).toContain("بازه‌های سطح هم‌پوشانی دارند.");
    expect(
      validateLevelCoverage([{ minimumScore: 0, maximumScore: 8 }], 10),
    ).toContain("بازه‌های سطح باید از صفر تا حداکثر امتیاز را پوشش دهند.");
  });

  it("omits correctness and explanations from learner DTOs", () => {
    const dto = toLearnerPreview({
      id: "version-id",
      title: "آزمون",
      instructions: "راهنما",
      timeLimitMinutes: 10,
      showProgress: true,
      allowPreviousNavigation: true,
      questions: [
        {
          id: "question-id",
          prompt: "پرسش",
          supportingText: null,
          explanation: "پاسخ محرمانه",
          sortOrder: 0,
          options: [
            {
              id: "option-id",
              label: "A",
              content: "گزینه",
              sortOrder: 0,
              isCorrect: true,
            },
          ],
        },
      ],
    });
    expect(containsCorrectAnswerField(dto)).toBe(false);
    expect(JSON.stringify(dto)).not.toContain("پاسخ محرمانه");
    expect(JSON.stringify(dto)).not.toContain("isCorrect");
  });
});
