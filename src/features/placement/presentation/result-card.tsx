import Link from "next/link";

import type { getLearnerResult } from "../infrastructure/learner-queries";

type LearnerResult = Awaited<ReturnType<typeof getLearnerResult>>;

export function PlacementResultCard({ result }: { result: LearnerResult }) {
  const isV2 = result.correctCount !== null;
  const approval = result.approvalRequest;
  const approved = approval?.status === "APPROVED";
  const paid = approval?.paymentOrder?.status === "PAID";
  const suggestedCourse = approval?.suggestedCourse.title ?? result.levelTitle;
  const approvedCourse = approval?.approvedCourse?.title ?? suggestedCourse;

  return (
    <article className="placement-card placement-result-card">
      <header className="placement-result-header">
        <span className="placement-result-check" aria-hidden="true">
          ✓
        </span>
        <p className="placement-kicker">آزمون به پایان رسید</p>
        <h1>{result.testTitle}</h1>
        <time dateTime={result.completedAt.toISOString()}>
          {result.completedAt.toLocaleString("fa-IR")}
        </time>
      </header>

      <section className="placement-score-panel" aria-label="امتیاز نهایی">
        <strong>{result.score.toLocaleString("fa-IR")}</strong>
        <span>از {result.maximumScore.toLocaleString("fa-IR")}</span>
      </section>

      <section
        className="placement-course-result"
        aria-labelledby="placement-course-result-title"
      >
        <h2 id="placement-course-result-title">
          {isV2 ? "سطح پیشنهادی شما" : "نتیجه سطح شما"}
        </h2>
        <strong>{suggestedCourse}</strong>
        {result.description ? <p>{result.description}</p> : null}
        {isV2 ? (
          <p>
            پیشنهاد نهایی پس از بررسی و مصاحبه آنلاین توسط تیم آموزشی تأیید
            می‌شود.
          </p>
        ) : result.recommendationText ? (
          <p>{result.recommendationText}</p>
        ) : null}
      </section>

      {result.status === "REVIEW_PENDING" ? (
        <section className="placement-approval-state is-pending" role="status">
          <span className="placement-state-icon" aria-hidden="true">
            …
          </span>
          <div>
            <span className="placement-status-badge">در انتظار بررسی</span>
            <h2>نتیجه تکمیلی در حال بررسی است</h2>
            <p>
              نتیجه خودکار ثبت شده و بخش گفتاری یا نوشتاری توسط تیم آموزشی بررسی
              می‌شود.
            </p>
          </div>
        </section>
      ) : null}

      {isV2 ? (
        approval ? (
          <section
            className={`placement-approval-state ${approved ? "is-approved" : "is-pending"}`}
            role="status"
          >
            <span className="placement-state-icon" aria-hidden="true">
              {approved ? "✓" : "⌛"}
            </span>
            <div>
              <span className="placement-status-badge">
                {approved ? "تأیید شده" : "در انتظار تأیید"}
              </span>
              <h2>
                {approved ? approvedCourse : approval.suggestedCourse.title}
              </h2>
              <p>
                {approved
                  ? `پس از بررسی و مصاحبه، دوره نهایی شما ${approvedCourse} است.`
                  : "کارشناسان ما برای تأیید نهایی سطح و انجام مصاحبه آنلاین با شما تماس خواهند گرفت."}
              </p>
            </div>
            {approved && !paid ? (
              <Link
                className="ui-button ui-button--primary ui-button--medium"
                href={`/account/course-payment/${approval.id}`}
              >
                پرداخت و ثبت‌نام {approvedCourse}
              </Link>
            ) : null}
            {paid ? <strong>پرداخت با موفقیت انجام شد</strong> : null}
          </section>
        ) : (
          <section
            className="placement-approval-state is-pending"
            role="status"
          >
            <span className="placement-state-icon" aria-hidden="true">
              …
            </span>
            <div>
              <span className="placement-status-badge">در انتظار بررسی</span>
              <h2>پیشنهاد دوره نیاز به بررسی دارد</h2>
              <p>
                برای این امتیاز پیشنهاد یکتایی پیدا نشد؛ تیم آموزشی نتیجه را
                بررسی می‌کند.
              </p>
            </div>
          </section>
        )
      ) : null}

      {!isV2 ? (
        <section
          className="placement-result-section"
          aria-labelledby="placement-skills-title"
        >
          <h2 id="placement-skills-title">تفکیک مهارت‌ها</h2>
          <ul className="placement-result-skills">
            {result.skills.map((skill) => (
              <li key={skill.key}>
                <div>
                  <strong>{skill.title}</strong>
                  <span>
                    {skill.earnedScore.toLocaleString("fa-IR")} از{" "}
                    {skill.maximumScore.toLocaleString("fa-IR")}
                  </span>
                </div>
                {skill.percentage === null ? null : (
                  <progress max={100} value={skill.percentage}>
                    {skill.percentage.toLocaleString("fa-IR")}٪
                  </progress>
                )}
                <small>
                  درست {skill.correctCount.toLocaleString("fa-IR")}، نادرست{" "}
                  {skill.incorrectCount.toLocaleString("fa-IR")}، بی‌پاسخ{" "}
                  {skill.unansweredCount.toLocaleString("fa-IR")}
                </small>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <nav className="placement-result-actions" aria-label="اقدام‌های نتیجه">
        <Link
          className="ui-button ui-button--primary ui-button--medium"
          href="/account/placement-tests"
        >
          سابقه آزمون‌ها
        </Link>
        <Link
          className="ui-button ui-button--outline ui-button--medium"
          href="/courses"
        >
          مشاهده دوره‌ها
        </Link>
      </nav>
    </article>
  );
}
