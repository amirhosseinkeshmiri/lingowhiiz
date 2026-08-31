import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { getLearnerResult } from "@/features/placement/infrastructure/learner-queries";

export const metadata: Metadata = {
  title: "نتیجه تعیین سطح",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function ResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const user = await requireAuthenticatedUser(
    `/placement-test/results/${attemptId}`,
  );
  const result = await getLearnerResult(attemptId, user.id).catch(() => null);
  if (!result) notFound();
  const isV2 = result.correctCount !== null;
  return (
    <div className="placement-run ui-container">
      <article className="placement-run-card">
        <p className="home-eyebrow">نتیجه آزمون</p>
        <h1>{result.testTitle}</h1>
        <p>{result.completedAt.toLocaleString("fa-IR")}</p>
        <div className="placement-score">
          <strong>{result.score}</strong>
          <span>از {result.maximumScore}</span>
        </div>
        <h2>{isV2 ? "سطح پیشنهادی شما" : result.levelTitle}</h2>
        {isV2 ? (
          <p>
            <strong>{result.levelTitle}</strong>
          </p>
        ) : null}
        {result.description ? <p>{result.description}</p> : null}
        {result.status === "REVIEW_PENDING" ? (
          <div className="ui-alert ui-alert--warning" role="status">
            <span aria-hidden="true">●</span>
            <p>
              نتیجهٔ خودکار ثبت شده است و نتیجهٔ نهایی پس از بررسی گفتاری یا
              نوشتاری تکمیل می‌شود.
            </p>
          </div>
        ) : null}
        {!isV2 ? (
          <section>
            <h2>تفکیک مهارت‌ها</h2>
            <ul className="placement-skills">
              {result.skills.map((skill) => (
                <li key={skill.key}>
                  <div>
                    <strong>{skill.title}</strong>
                    <span>
                      {skill.earnedScore} از {skill.maximumScore}
                    </span>
                  </div>
                  {skill.percentage === null ? null : (
                    <progress max={100} value={skill.percentage}>
                      {skill.percentage}٪
                    </progress>
                  )}
                  <small>
                    درست {skill.correctCount}، نادرست {skill.incorrectCount}،
                    بی‌پاسخ {skill.unansweredCount}
                  </small>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <section>
          <h2>دوره پیشنهادی</h2>
          {isV2 ? (
            <p>
              برای تأیید نهایی سطح، منتظر تماس ما جهت انجام مصاحبه آنلاین باشید.
            </p>
          ) : result.recommendationText ? (
            <p>{result.recommendationText}</p>
          ) : null}
          {result.approvalRequest ? (
            <div className="ui-alert" role="status">
              <p>
                دوره{" "}
                <strong>{result.approvalRequest.suggestedCourse.title}</strong>{" "}
                برای شما پیشنهاد شده است. وضعیت:{" "}
                {result.approvalRequest.status === "APPROVED"
                  ? "تأییدشده"
                  : "در انتظار تأیید مدیر"}
                .
              </p>
            </div>
          ) : (
            <div className="ui-alert ui-alert--warning" role="status">
              <p>
                برای این امتیاز پیشنهاد یکتایی پیدا نشد؛ تیم آموزشی نتیجه را
                بررسی می‌کند.
              </p>
            </div>
          )}
          {result.approvalRequest?.status === "APPROVED" ? (
            <Link
              className="ui-button ui-button--primary ui-button--medium"
              href={`/account/course-payment/${result.approvalRequest.id}`}
            >
              ادامه به مرحله پرداخت
            </Link>
          ) : null}
        </section>
        <div className="placement-run-actions">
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
        </div>
      </article>
    </div>
  );
}
