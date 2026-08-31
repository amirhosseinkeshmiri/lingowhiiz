export type PlacementV2Range = {
  courseId: string;
  scoreMin: number;
  scoreMax: number;
};

export function validateFourOptionQuestion(question: {
  prompt: string;
  options: readonly { content: string; isCorrect: boolean }[];
}) {
  const errors: string[] = [];
  if (!question.prompt.trim()) errors.push("متن سؤال لازم است.");
  if (question.options.length !== 4)
    errors.push("هر سؤال باید دقیقاً چهار گزینه داشته باشد.");
  if (question.options.some(({ content }) => !content.trim()))
    errors.push("متن هر چهار گزینه لازم است.");
  if (question.options.filter(({ isCorrect }) => isCorrect).length !== 1)
    errors.push("هر سؤال باید دقیقاً یک پاسخ درست داشته باشد.");
  return errors;
}

export function normalizedPlacementScore(
  correctCount: number,
  totalQuestions: number,
  maximumScore: number,
) {
  if (!Number.isInteger(correctCount) || correctCount < 0)
    throw new Error("Correct count must be a non-negative integer.");
  if (!Number.isInteger(totalQuestions) || totalQuestions <= 0)
    throw new Error("Total questions must be a positive integer.");
  if (!Number.isInteger(maximumScore) || maximumScore <= 0)
    throw new Error("Maximum score must be a positive integer.");
  const boundedCorrect = Math.min(correctCount, totalQuestions);
  return Math.min(
    maximumScore,
    Math.max(0, Math.round((boundedCorrect * maximumScore) / totalQuestions)),
  );
}

export function validateCompleteCourseCoverage(
  ranges: readonly PlacementV2Range[],
  maximumScore: number,
) {
  if (!Number.isInteger(maximumScore) || maximumScore <= 0)
    return ["حداکثر امتیاز باید عدد صحیح مثبت باشد."];
  if (!ranges.length) return ["حداقل یک دوره مرتبط لازم است."];
  const errors: string[] = [];
  if (new Set(ranges.map(({ courseId }) => courseId)).size !== ranges.length)
    errors.push("هر دوره فقط یک‌بار می‌تواند به آزمون افزوده شود.");
  const sorted = [...ranges].sort(
    (a, b) => a.scoreMin - b.scoreMin || a.scoreMax - b.scoreMax,
  );
  let expectedMinimum = 0;
  for (const range of sorted) {
    if (
      !Number.isInteger(range.scoreMin) ||
      !Number.isInteger(range.scoreMax) ||
      range.scoreMin < 0 ||
      range.scoreMin > range.scoreMax ||
      range.scoreMax > maximumScore
    ) {
      errors.push("بازه امتیاز یکی از دوره‌ها معتبر نیست.");
      continue;
    }
    if (range.scoreMin < expectedMinimum)
      errors.push("بازه‌های دوره‌ها هم‌پوشانی دارند.");
    if (range.scoreMin > expectedMinimum)
      errors.push(`امتیاز ${expectedMinimum} در هیچ بازه‌ای قرار ندارد.`);
    expectedMinimum = Math.max(expectedMinimum, range.scoreMax + 1);
  }
  if (sorted[0]?.scoreMin !== 0)
    errors.push("پوشش امتیاز باید از صفر شروع شود.");
  if (expectedMinimum !== maximumScore + 1)
    errors.push("بازه‌ها باید تا حداکثر امتیاز آزمون را کامل پوشش دهند.");
  return [...new Set(errors)];
}

export function matchVersionCourse<T extends PlacementV2Range>(
  ranges: readonly T[],
  score: number,
) {
  const matches = ranges.filter(
    ({ scoreMin, scoreMax }) => score >= scoreMin && score <= scoreMax,
  );
  if (matches.length === 1)
    return { kind: "matched" as const, course: matches[0]! };
  if (matches.length === 0) return { kind: "none" as const };
  return { kind: "multiple" as const, courses: matches };
}
