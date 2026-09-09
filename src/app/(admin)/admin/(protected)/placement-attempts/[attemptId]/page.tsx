import Link from "next/link";
import { notFound } from "next/navigation";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  addPlacementReviewNoteAction,
  updatePlacementReviewStatusAction,
} from "@/features/placement/application/actions";
import { getPlacementAttemptDetail } from "@/features/placement/infrastructure/queries";

export default async function PlacementAttemptDetailPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const actor = await requireAdminRoutePermission("placement_attempts.view");
  const { attemptId } = await params;
  const canReview = actor.permissions.has("placement_attempts.review");
  const canNote = actor.permissions.has("placement_attempts.note");
  const attempt = await getPlacementAttemptDetail(attemptId, canReview);
  if (!attempt) notFound();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">تلاش خصوصی کاربر</p>
          <h1>{attempt.test.title}</h1>
          <p>
            {attempt.user.displayName ?? "کاربر"} ·{" "}
            <a href={`tel:${attempt.user.phoneNumber}`}>
              <bdi dir="ltr">{attempt.user.displayPhone}</bdi>
            </a>{" "}
            · نسخه {attempt.testVersion.versionNumber}
          </p>
        </div>
      </header>
      <div className="placement-result-summary">
        <dl>
          <div>
            <dt>وضعیت</dt>
            <dd>{attempt.status}</dd>
          </div>
          <div>
            <dt>بررسی</dt>
            <dd>{attempt.reviewStatus}</dd>
          </div>
          <div>
            <dt>امتیاز</dt>
            <dd>
              {attempt.score ?? "—"} /{" "}
              {attempt.maximumScore ?? attempt.testVersion.maximumScore}
            </dd>
          </div>
          <div>
            <dt>سطح</dt>
            <dd>{attempt.calculatedLevelTitle ?? "—"}</dd>
          </div>
          <div>
            <dt>شروع</dt>
            <dd>{attempt.startedAt.toLocaleString("fa-IR")}</dd>
          </div>
          <div>
            <dt>پایان</dt>
            <dd>{attempt.completedAt?.toLocaleString("fa-IR") ?? "—"}</dd>
          </div>
        </dl>
      </div>
      {canReview ? (
        <form
          action={updatePlacementReviewStatusAction}
          className="placement-inline-form"
        >
          <input type="hidden" name="attemptId" value={attempt.id} />
          <label>
            وضعیت بررسی
            <select
              className="ui-select"
              name="reviewStatus"
              defaultValue={attempt.reviewStatus}
            >
              {[
                "NOT_REQUIRED",
                "PENDING",
                "IN_REVIEW",
                "REVIEWED",
                "FOLLOW_UP_REQUIRED",
              ].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <button className="ui-button ui-button--primary ui-button--small">
            ثبت وضعیت
          </button>
        </form>
      ) : null}
      <section className="catalog-editor__section">
        <h2>تفکیک مهارت</h2>
        {attempt.result?.skillResults.length ? (
          <ul>
            {attempt.result.skillResults.map((skill) => (
              <li key={skill.id}>
                <strong>{skill.skillTitleSnapshot}</strong> —{" "}
                {skill.earnedScore} از {skill.maximumScore}; درست{" "}
                {skill.correctCount}، نادرست {skill.incorrectCount}، بی‌پاسخ{" "}
                {skill.unansweredCount}
              </li>
            ))}
          </ul>
        ) : (
          <p>نتیجه مهارتی ثبت نشده است.</p>
        )}
      </section>
      <section className="catalog-editor__section">
        <h2>بررسی سؤال‌به‌سؤال</h2>
        {attempt.answers.length ? (
          <ol className="placement-answer-review">
            {attempt.answers.map((answer) => (
              <li key={answer.id}>
                <h3>{answer.versionQuestion.prompt}</h3>
                <p>
                  {answer.versionQuestion.skillTitleSnapshot} ·{" "}
                  {answer.versionQuestion.difficulty}
                </p>
                <p>
                  <strong>پاسخ انتخابی:</strong>{" "}
                  {answer.selectedOptionSnapshot ?? "بی‌پاسخ"}
                </p>
                {canReview ? (
                  <>
                    <p>
                      <strong>پاسخ درست:</strong>{" "}
                      {answer.correctOptionSnapshot ?? "—"}
                    </p>
                    <p>
                      <strong>ارزیابی:</strong>{" "}
                      {answer.isCorrect === null
                        ? "نامشخص"
                        : answer.isCorrect
                          ? "درست"
                          : "نادرست"}
                    </p>
                    {answer.versionQuestion.explanation ? (
                      <p>
                        <strong>توضیح:</strong>{" "}
                        {answer.versionQuestion.explanation}
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p>نمایش پاسخ درست نیازمند مجوز بررسی است.</p>
                )}
                <p>
                  {answer.awardedScore ?? 0} از {answer.maximumScore} امتیاز
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p>پاسخی ثبت نشده است.</p>
        )}
      </section>
      <section className="catalog-editor__section">
        <h2>یادداشت‌های داخلی</h2>
        {attempt.reviewNotes.length ? (
          <ol>
            {attempt.reviewNotes.map((note) => (
              <li key={note.id}>
                <p>{note.content}</p>
                <small>
                  {getUserDisplayName(note.authorUser.profile, "مدیر مجاز")} ·{" "}
                  {note.createdAt.toLocaleString("fa-IR")}
                </small>
              </li>
            ))}
          </ol>
        ) : (
          <p>یادداشتی وجود ندارد.</p>
        )}
        {canNote ? (
          <form action={addPlacementReviewNoteAction}>
            <input type="hidden" name="attemptId" value={attempt.id} />
            <label>
              یادداشت داخلی
              <textarea
                className="ui-textarea"
                name="content"
                required
                minLength={2}
                maxLength={4000}
              />
            </label>
            <button className="ui-button ui-button--primary ui-button--small">
              افزودن یادداشت
            </button>
          </form>
        ) : null}
      </section>
      <section className="catalog-editor__section">
        <h2>تلاش‌های مرتبط همین کاربر</h2>
        {attempt.relatedAttempts.length ? (
          <ul>
            {attempt.relatedAttempts.map((item) => (
              <li key={item.id}>
                <Link href={`/admin/placement-attempts/${item.id}`}>
                  {item.startedAt.toLocaleString("fa-IR")} · {item.status} ·{" "}
                  {item.score ?? "—"}/{item.maximumScore ?? "—"}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>تلاش دیگری وجود ندارد.</p>
        )}
      </section>
    </section>
  );
}
