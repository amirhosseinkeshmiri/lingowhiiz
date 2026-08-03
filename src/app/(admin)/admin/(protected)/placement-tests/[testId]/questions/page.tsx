import Link from "next/link";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { placementQuestionCommandAction } from "@/features/placement/application/actions";
import { getPlacementQuestions } from "@/features/placement/infrastructure/queries";

export default async function PlacementQuestionsPage({
  params,
}: {
  params: Promise<{ testId: string }>;
}) {
  await requireAdminRoutePermission("placement_tests.edit");
  const { testId } = await params;
  const questions = await getPlacementQuestions(testId);
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">بانک پیش‌نویس</p>
          <h1>سؤال‌های آزمون</h1>
          <p>جابجایی با کنترل‌های صفحه‌کلیدپذیر انجام می‌شود.</p>
        </div>
        <Link
          className="ui-button ui-button--secondary ui-button--medium"
          href={`/admin/placement-tests/${testId}/questions/new`}
        >
          سؤال جدید
        </Link>
      </header>
      {questions.length ? (
        <ol className="placement-question-list">
          {questions.map((question, index) => (
            <li
              key={question.id}
              className={
                question.status === "ARCHIVED" ? "is-archived" : undefined
              }
            >
              <div>
                <span className="catalog-status">{question.status}</span>
                <h2>
                  {index + 1}. {question.prompt}
                </h2>
                <p>
                  {question.skillCategory.title} · {question.difficulty} ·{" "}
                  {question.scoreWeight} امتیاز · {question.options.length}{" "}
                  گزینه
                </p>
              </div>
              <div className="placement-question-actions">
                <Link
                  href={`/admin/placement-tests/${testId}/questions/${question.id}/edit`}
                >
                  ویرایش
                </Link>
                {question.status === "ACTIVE" ? (
                  <>
                    <form action={placementQuestionCommandAction}>
                      <input type="hidden" name="testId" value={testId} />
                      <input
                        type="hidden"
                        name="questionId"
                        value={question.id}
                      />
                      <button
                        name="command"
                        value="up"
                        aria-label={`انتقال سؤال ${index + 1} به بالا`}
                      >
                        ↑
                      </button>
                      <button
                        name="command"
                        value="down"
                        aria-label={`انتقال سؤال ${index + 1} به پایین`}
                      >
                        ↓
                      </button>
                      <button name="command" value="duplicate">
                        کپی
                      </button>
                      <button name="command" value="archive">
                        آرشیو
                      </button>
                    </form>
                  </>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div className="catalog-empty">
          <h2>سؤالی ساخته نشده است</h2>
          <p>برای انتشار حداقل یک سؤال معتبر لازم است.</p>
        </div>
      )}
    </section>
  );
}
