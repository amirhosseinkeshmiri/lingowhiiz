import { toLearnerPreview } from "../domain/learner-dto";

type PreviewData = Parameters<typeof toLearnerPreview>[0] & {
  questions: (Parameters<typeof toLearnerPreview>[0]["questions"][number] & {
    explanation?: string | null;
  })[];
};

export function PlacementPreview({
  data,
  review,
}: {
  data: PreviewData;
  review: boolean;
}) {
  const learner = toLearnerPreview(data);
  return (
    <section className="placement-preview" aria-labelledby="preview-title">
      <header>
        <p className="admin-eyebrow">
          {review ? "بازبینی پاسخ مدیر" : "پیش‌نمایش زبان‌آموز"}
        </p>
        <h1 id="preview-title">{learner.title}</h1>
        <p className="catalog-incomplete">
          این پیش‌نمایش تلاش واقعی ایجاد نمی‌کند.
        </p>
        <p>{learner.instructions}</p>
      </header>
      <ol className="placement-preview__questions">
        {learner.questions.map((question, index) => {
          const source = data.questions.find(
            (item) => item.id === question.id,
          )!;
          return (
            <li key={question.id}>
              <h2>سؤال {index + 1}</h2>
              <p>{question.prompt}</p>
              {question.supportingText ? (
                <p>{question.supportingText}</p>
              ) : null}
              <ul>
                {question.options.map((option) => {
                  const original = source.options.find(
                    (item) => item.id === option.id,
                  );
                  const correct = review && original?.isCorrect;
                  return (
                    <li
                      key={option.id}
                      className={correct ? "is-correct" : undefined}
                    >
                      {option.label}. {option.content}
                      {correct ? <strong> — پاسخ درست</strong> : null}
                    </li>
                  );
                })}
              </ul>
              {review && source.explanation ? (
                <p>
                  <strong>توضیح:</strong> {source.explanation}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
