import { describe, expect, it } from "vitest";

import { containsCorrectAnswerField, toLearnerPreview } from "./learner-dto";
import {
  placementV2DraftInputSchema,
  placementV2InputSchema,
  validateLevelCoverage,
} from "./validation";

describe("placement authoring integrity", () => {
  it("validates the complete simplified authoring payload", () => {
    const input = {
      title: "آزمون زبان",
      maximumScore: 30,
      courses: [
        {
          courseId: "00000000-0000-4000-8000-000000000001",
          scoreMin: 0,
          scoreMax: 30,
        },
      ],
      questions: [
        {
          prompt: "کدام پاسخ درست است؟",
          options: ["یک", "دو", "سه", "چهار"],
          correctIndex: 1,
        },
      ],
    };
    expect(placementV2InputSchema.safeParse(input).success).toBe(true);
    expect(
      placementV2InputSchema.safeParse({
        ...input,
        questions: [{ ...input.questions[0]!, options: ["یک", "دو", "سه"] }],
      }).success,
    ).toBe(false);
    expect(
      placementV2InputSchema.safeParse({
        ...input,
        questions: [{ ...input.questions[0]!, prompt: "" }],
      }).success,
    ).toBe(false);
  });

  it("allows incomplete draft input while rejecting it for publication", () => {
    const incomplete = {
      title: "",
      maximumScore: "",
      courses: [],
      questions: [],
    };

    expect(placementV2DraftInputSchema.safeParse(incomplete).success).toBe(
      true,
    );
    expect(placementV2InputSchema.safeParse(incomplete).success).toBe(false);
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
