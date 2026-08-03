export type ScoringQuestion = {
  id: string;
  scoreWeight: number;
  skillCategoryId: string;
  skillKey: string;
  skillTitle: string;
  correctOptionId: string;
  selectedOptionId: string | null;
};

export type LevelRule = {
  key: string;
  title: string;
  minimumScore: number;
  maximumScore: number;
  description: string | null;
  recommendationText: string | null;
};

export function scorePlacement(
  questions: readonly ScoringQuestion[],
  expectedMaximum: number,
) {
  if (!questions.length || questions.some((item) => item.scoreWeight <= 0))
    throw new Error("Malformed immutable placement version.");
  const maximumScore = questions.reduce(
    (sum, item) => sum + item.scoreWeight,
    0,
  );
  if (maximumScore !== expectedMaximum)
    throw new Error("Placement maximum score mismatch.");
  const skills = new Map<
    string,
    {
      skillCategoryId: string;
      skillKey: string;
      skillTitle: string;
      earnedScore: number;
      maximumScore: number;
      answeredCount: number;
      correctCount: number;
      incorrectCount: number;
      unansweredCount: number;
    }
  >();
  const answers = questions.map((question) => {
    const answered = question.selectedOptionId !== null;
    const correct =
      answered && question.selectedOptionId === question.correctOptionId;
    const awardedScore = correct ? question.scoreWeight : 0;
    const skill = skills.get(question.skillKey) ?? {
      skillCategoryId: question.skillCategoryId,
      skillKey: question.skillKey,
      skillTitle: question.skillTitle,
      earnedScore: 0,
      maximumScore: 0,
      answeredCount: 0,
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: 0,
    };
    skill.earnedScore += awardedScore;
    skill.maximumScore += question.scoreWeight;
    skill.answeredCount += answered ? 1 : 0;
    skill.correctCount += correct ? 1 : 0;
    skill.incorrectCount += answered && !correct ? 1 : 0;
    skill.unansweredCount += answered ? 0 : 1;
    skills.set(question.skillKey, skill);
    return { questionId: question.id, isCorrect: correct, awardedScore };
  });
  return {
    automaticScore: answers.reduce(
      (sum, answer) => sum + answer.awardedScore,
      0,
    ),
    maximumScore,
    answers,
    skills: [...skills.values()],
  };
}

export function selectPlacementLevel<T extends LevelRule>(
  rules: readonly T[],
  score: number,
): T {
  const matches = rules.filter(
    (rule) => score >= rule.minimumScore && score <= rule.maximumScore,
  );
  if (matches.length !== 1)
    throw new Error("Placement level configuration is invalid.");
  return matches[0]!;
}
