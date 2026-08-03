type VersionForLearner = {
  id: string;
  title: string;
  instructions: string;
  timeLimitMinutes: number | null;
  showProgress: boolean;
  allowPreviousNavigation: boolean;
  questions: readonly {
    id: string;
    prompt: string;
    supportingText: string | null;
    explanation?: string | null;
    sortOrder: number;
    options: readonly {
      id: string;
      label: string;
      content: string;
      sortOrder: number;
      isCorrect: boolean;
    }[];
  }[];
};

export function toLearnerPreview(version: VersionForLearner) {
  return {
    versionId: version.id,
    title: version.title,
    instructions: version.instructions,
    timeLimitMinutes: version.timeLimitMinutes,
    showProgress: version.showProgress,
    allowPreviousNavigation: version.allowPreviousNavigation,
    questions: version.questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      supportingText: question.supportingText,
      sortOrder: question.sortOrder,
      options: question.options.map(({ id, label, content, sortOrder }) => ({
        id,
        label,
        content,
        sortOrder,
      })),
    })),
  };
}

export function containsCorrectAnswerField(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some(containsCorrectAnswerField);
  return Object.entries(value).some(
    ([key, child]) =>
      ["isCorrect", "correctOptionId", "correctOptionSnapshot"].includes(key) ||
      containsCorrectAnswerField(child),
  );
}
