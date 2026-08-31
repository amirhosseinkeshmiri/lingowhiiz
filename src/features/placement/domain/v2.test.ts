import { describe, expect, it } from "vitest";
import {
  matchVersionCourse,
  normalizedPlacementScore,
  validateCompleteCourseCoverage,
  validateFourOptionQuestion,
} from "./v2";

const valid = [
  { courseId: "a", scoreMin: 0, scoreMax: 10 },
  { courseId: "b", scoreMin: 11, scoreMax: 20 },
  { courseId: "c", scoreMin: 21, scoreMax: 30 },
];

describe("Placement Test V2", () => {
  it.each([
    [0, 25, 30, 0],
    [20, 25, 30, 24],
    [25, 25, 30, 30],
    [1, 3, 10, 3],
    [2, 3, 10, 7],
    [99, 25, 30, 30],
  ])("normalizes %i/%i with max %i to %i", (correct, total, max, expected) => {
    expect(normalizedPlacementScore(correct, total, max)).toBe(expected);
  });

  it("rejects invalid divisors and maximum scores", () => {
    expect(() => normalizedPlacementScore(0, 0, 30)).toThrow();
    expect(() => normalizedPlacementScore(0, 1, 0)).toThrow();
  });

  it("requires complete non-overlapping inclusive coverage", () => {
    expect(validateCompleteCourseCoverage(valid, 30)).toEqual([]);
    expect(
      validateCompleteCourseCoverage(
        [{ courseId: "a", scoreMin: 0, scoreMax: 30 }],
        30,
      ),
    ).toEqual([]);
    expect(
      validateCompleteCourseCoverage(
        [{ ...valid[0]! }, { ...valid[1]!, scoreMin: 10 }, valid[2]!],
        30,
      ),
    ).toContain("بازه‌های دوره‌ها هم‌پوشانی دارند.");
    expect(
      validateCompleteCourseCoverage(
        [{ ...valid[0]! }, { ...valid[1]!, scoreMin: 12 }, valid[2]!],
        30,
      ),
    ).toContain("امتیاز 11 در هیچ بازه‌ای قرار ندارد.");
    expect(
      validateCompleteCourseCoverage(
        [{ ...valid[0]!, scoreMin: 1 }, valid[1]!, valid[2]!],
        30,
      ),
    ).toContain("پوشش امتیاز باید از صفر شروع شود.");
    expect(
      validateCompleteCourseCoverage(
        [valid[0]!, valid[1]!, { ...valid[2]!, scoreMax: 29 }],
        30,
      ),
    ).toContain("بازه‌ها باید تا حداکثر امتیاز آزمون را کامل پوشش دهند.");
  });

  it("matches one immutable version course and reports corruption", () => {
    expect(matchVersionCourse(valid, 11)).toMatchObject({
      kind: "matched",
      course: { courseId: "b" },
    });
    expect(matchVersionCourse(valid, 31)).toEqual({ kind: "none" });
    expect(
      matchVersionCourse(
        [...valid, { courseId: "x", scoreMin: 10, scoreMax: 12 }],
        11,
      ),
    ).toMatchObject({ kind: "multiple" });
  });

  it("requires four non-empty options and exactly one correct answer", () => {
    const option = (content: string, isCorrect = false) => ({
      content,
      isCorrect,
    });
    const validQuestion = {
      prompt: "پرسش",
      options: [option("یک", true), option("دو"), option("سه"), option("چهار")],
    };
    expect(validateFourOptionQuestion(validQuestion)).toEqual([]);
    expect(
      validateFourOptionQuestion({
        ...validQuestion,
        options: validQuestion.options.slice(0, 3),
      }),
    ).toContain("هر سؤال باید دقیقاً چهار گزینه داشته باشد.");
    expect(
      validateFourOptionQuestion({
        ...validQuestion,
        options: [...validQuestion.options, option("پنج")],
      }),
    ).toContain("هر سؤال باید دقیقاً چهار گزینه داشته باشد.");
    expect(
      validateFourOptionQuestion({
        ...validQuestion,
        options: validQuestion.options.map((item) => ({
          ...item,
          isCorrect: false,
        })),
      }),
    ).toContain("هر سؤال باید دقیقاً یک پاسخ درست داشته باشد.");
    expect(
      validateFourOptionQuestion({
        ...validQuestion,
        options: validQuestion.options.map((item, index) => ({
          ...item,
          isCorrect: index < 2,
        })),
      }),
    ).toContain("هر سؤال باید دقیقاً یک پاسخ درست داشته باشد.");
    expect(
      validateFourOptionQuestion({
        ...validQuestion,
        options: [option("", true), ...validQuestion.options.slice(1)],
      }),
    ).toContain("متن هر چهار گزینه لازم است.");
    expect(
      validateFourOptionQuestion({ ...validQuestion, prompt: " " }),
    ).toContain("متن سؤال لازم است.");
  });
});
