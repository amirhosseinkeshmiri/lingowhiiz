import { describe, expect, it } from "vitest";

import {
  calculateExpiration,
  canTransitionAttempt,
  isAttemptExpired,
} from "./attempt-state";
import { answerInputSchema } from "./attempt-validation";
import { deliveryOrder } from "./ordering";
import { scorePlacement, selectPlacementLevel } from "./scoring";

describe("placement attempt domain", () => {
  it("enforces every documented status transition", () => {
    expect(canTransitionAttempt("STARTED", "IN_PROGRESS")).toBe(true);
    expect(canTransitionAttempt("IN_PROGRESS", "SUBMITTED")).toBe(true);
    expect(canTransitionAttempt("SUBMITTED", "COMPLETED")).toBe(true);
    expect(canTransitionAttempt("SUBMITTED", "REVIEW_PENDING")).toBe(true);
    expect(canTransitionAttempt("IN_PROGRESS", "EXPIRED")).toBe(true);
    for (const terminal of [
      "COMPLETED",
      "REVIEW_PENDING",
      "EXPIRED",
      "ABANDONED",
    ] as const)
      expect(canTransitionAttempt(terminal, "IN_PROGRESS")).toBe(false);
  });

  it("calculates and evaluates expiration using the supplied server time", () => {
    const start = new Date("2026-08-03T10:00:00.000Z");
    const expiry = calculateExpiration(start, 30);
    expect(expiry?.toISOString()).toBe("2026-08-03T10:30:00.000Z");
    expect(isAttemptExpired(expiry, new Date("2026-08-03T10:29:59.999Z"))).toBe(
      false,
    );
    expect(isAttemptExpired(expiry, new Date("2026-08-03T10:30:00.000Z"))).toBe(
      true,
    );
    expect(calculateExpiration(start, null)).toBeNull();
  });

  it("preserves configured order when randomization is disabled", () => {
    const values = ["a", "b", "c", "d"];
    expect(deliveryOrder(values, false)).toEqual(values);
    expect(deliveryOrder(values, false)).not.toBe(values);
  });

  it("accepts only strict server-safe answer input", () => {
    const valid = {
      optionId: "8a3a0b7f-1336-4f68-966b-ef502ba03e2a",
      currentQuestionOrder: 2,
    };
    expect(answerInputSchema.parse(valid)).toEqual(valid);
    expect(() => answerInputSchema.parse({ ...valid, score: 10 })).toThrow();
    expect(() =>
      answerInputSchema.parse({ ...valid, isCorrect: true }),
    ).toThrow();
  });

  it("scores correct, incorrect, and unanswered questions by skill", () => {
    const questions = [
      {
        id: "q1",
        scoreWeight: 3,
        skillCategoryId: "s1",
        skillKey: "grammar",
        skillTitle: "گرامر",
        correctOptionId: "a",
        selectedOptionId: "a",
      },
      {
        id: "q2",
        scoreWeight: 2,
        skillCategoryId: "s1",
        skillKey: "grammar",
        skillTitle: "گرامر",
        correctOptionId: "b",
        selectedOptionId: "c",
      },
      {
        id: "q3",
        scoreWeight: 5,
        skillCategoryId: "s2",
        skillKey: "reading",
        skillTitle: "خواندن",
        correctOptionId: "d",
        selectedOptionId: null,
      },
    ];
    const result = scorePlacement(questions, 10);
    expect(result.automaticScore).toBe(3);
    expect(result.skills).toEqual([
      expect.objectContaining({
        earnedScore: 3,
        maximumScore: 5,
        answeredCount: 2,
        correctCount: 1,
        incorrectCount: 1,
        unansweredCount: 0,
      }),
      expect.objectContaining({
        earnedScore: 0,
        maximumScore: 5,
        answeredCount: 0,
        correctCount: 0,
        incorrectCount: 0,
        unansweredCount: 1,
      }),
    ]);
    expect(() => scorePlacement(questions, 9)).toThrow(/maximum/i);
  });

  it("selects exact threshold boundaries and rejects ambiguous coverage", () => {
    const rules = [
      {
        key: "a",
        title: "A",
        minimumScore: 0,
        maximumScore: 4,
        description: null,
        recommendationText: null,
      },
      {
        key: "b",
        title: "B",
        minimumScore: 5,
        maximumScore: 10,
        description: null,
        recommendationText: null,
      },
    ];
    expect(selectPlacementLevel(rules, 4).key).toBe("a");
    expect(selectPlacementLevel(rules, 5).key).toBe("b");
    expect(() =>
      selectPlacementLevel([...rules, { ...rules[0]!, key: "x" }], 2),
    ).toThrow();
  });
});
