import type { Metadata } from "next";
import Link from "next/link";

import { Badge, EmptyState, ErrorState } from "@/components/ui";
import {
  formatAccountDate,
  isResumableAttempt,
  learnerContactStatusLabels,
  placementStatusLabels,
} from "@/features/account/domain/presentation";
import {
  getLearnerAccount,
  getLearnerPlacementSummary,
  getRecentLearnerContacts,
} from "@/features/account/infrastructure/queries";
import {
  getUserDisplayName,
  isUserProfileComplete,
} from "@/features/account/domain/identity";
import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { formatPhoneForOwner } from "@/features/auth/domain/phone-display";

export const metadata: Metadata = { title: "نمای کلی" };

export default async function AccountPage() {
  const user = await requireAuthenticatedUser("/account");
  const [account, placement, contacts] = await Promise.all([
    getLearnerAccount(user.id),
    getLearnerPlacementSummary(user.id).then(
      (value) => ({ ok: true as const, value }),
      () => ({ ok: false as const }),
    ),
    getRecentLearnerContacts(user.id).then(
      (value) => ({ ok: true as const, value }),
      () => ({ ok: false as const }),
    ),
  ]);
  const displayName = getUserDisplayName(account.profile, "");
  return (
    <div className="account-page">
      <section className="account-welcome" aria-labelledby="account-title">
        <p className="account-eyebrow">نمای کلی حساب</p>
        <h1 id="account-title">
          {displayName ? `${displayName}، خوش آمدید` : "به حساب خود خوش آمدید"}
        </h1>
        <p>
          هویت ورود شما شمارهٔ{" "}
          <bdi dir="ltr">{formatPhoneForOwner(account.phoneNumber)}</bdi> است.
          از اینجا می‌توانید نتیجه‌ها و درخواست‌های خود را پیگیری کنید.
        </p>
        {!isUserProfileComplete(account.profile) ? (
          <div className="ui-alert ui-alert--information" role="note">
            <span aria-hidden="true">●</span>
            <p>
              برای تکمیل پروفایل، نام و نام خانوادگی خود را ثبت کنید.{" "}
              <Link href="/account/profile">تکمیل پروفایل</Link>
            </p>
          </div>
        ) : null}
      </section>

      <div className="account-overview-grid">
        <section
          className="account-panel"
          aria-labelledby="placement-summary-title"
        >
          <div className="account-panel__heading">
            <div>
              <p className="account-eyebrow">مسیر یادگیری</p>
              <h2 id="placement-summary-title">آخرین وضعیت تعیین سطح</h2>
            </div>
            <Link href="/account/placement-tests">مشاهده همه</Link>
          </div>
          {!placement.ok ? (
            <ErrorState
              title="دریافت سابقه ممکن نشد"
              description="بخش‌های دیگر حساب همچنان در دسترس‌اند. کمی بعد دوباره تلاش کنید."
            />
          ) : placement.value.latestAttempt ? (
            <div className="account-summary">
              <div className="account-summary__row">
                <strong>{placement.value.latestAttempt.test.title}</strong>
                <Badge>
                  {placementStatusLabels[placement.value.latestAttempt.status]}
                </Badge>
              </div>
              <p>
                آغاز در{" "}
                {formatAccountDate(placement.value.latestAttempt.startedAt)}
              </p>
              {placement.value.result ? (
                <>
                  <p>
                    سطح ثبت‌شده:{" "}
                    <bdi dir="auto">
                      <strong>{placement.value.result.levelTitle}</strong>
                    </bdi>
                  </p>
                  {placement.value.result.approvalRequest ? (
                    <p>
                      دوره پیشنهادی:{" "}
                      <strong>
                        {placement.value.result.approvalRequest.approvedCourse
                          ?.title ??
                          placement.value.result.approvalRequest.suggestedCourse
                            .title}
                      </strong>{" "}
                      ·{" "}
                      {placement.value.result.approvalRequest.status ===
                      "APPROVED"
                        ? "تأییدشده"
                        : "در انتظار تأیید مدیر"}
                    </p>
                  ) : null}
                  <Link
                    className="ui-button ui-button--primary ui-button--medium"
                    href={`/placement-test/results/${placement.value.result.attemptId}`}
                  >
                    مشاهده نتیجه
                  </Link>
                  {placement.value.result.approvalRequest?.status ===
                    "APPROVED" &&
                  placement.value.result.approvalRequest.paymentOrder
                    ?.status !== "PAID" ? (
                    <Link
                      className="ui-button ui-button--secondary ui-button--medium"
                      href={`/account/course-payment/${placement.value.result.approvalRequest.id}`}
                    >
                      پرداخت و ثبت‌نام{" "}
                      {placement.value.result.approvalRequest.approvedCourse
                        ?.title ??
                        placement.value.result.approvalRequest.suggestedCourse
                          .title}
                    </Link>
                  ) : null}
                </>
              ) : isResumableAttempt(placement.value.latestAttempt) ? (
                <Link
                  className="ui-button ui-button--primary ui-button--medium"
                  href={`/placement-test/attempts/${placement.value.latestAttempt.id}`}
                >
                  ادامه آزمون
                </Link>
              ) : null}
            </div>
          ) : (
            <EmptyState
              title="هنوز آزمونی ندارید"
              description="با یک آزمون تعیین سطح، مسیر مناسب‌تری برای مشاهده دوره‌ها پیدا کنید."
              action={<Link href="/placement-test">مشاهده آزمون‌ها</Link>}
            />
          )}
        </section>

        <section
          className="account-panel"
          aria-labelledby="recommendations-title"
        >
          <div className="account-panel__heading">
            <div>
              <p className="account-eyebrow">بر پایه نتیجه ثبت‌شده</p>
              <h2 id="recommendations-title">دوره‌های پیشنهادی</h2>
            </div>
            <Link href="/courses">همه دوره‌ها</Link>
          </div>
          {!placement.ok ? (
            <ErrorState
              title="پیشنهادها در دسترس نیستند"
              description="برای مشاهده دوره‌های منتشرشده می‌توانید به فهرست دوره‌ها بروید."
            />
          ) : placement.value.result?.recommendations.some(
              (course) => course.href,
            ) ? (
            <ul className="account-recommendations">
              {placement.value.result.recommendations
                .filter((course) => course.href)
                .map((course) => (
                  <li key={course.title}>
                    <Link href={course.href!}>{course.title}</Link>
                    <span>پیشنهادشده بر اساس نتیجه تعیین سطح شما</span>
                  </li>
                ))}
            </ul>
          ) : (
            <EmptyState
              title="پیشنهاد فعالی ثبت نشده است"
              description="پیشنهادها فقط از نتیجه تعیین سطح و دوره‌های منتشرشده به دست می‌آیند."
              action={<Link href="/courses">مرور دوره‌های منتشرشده</Link>}
            />
          )}
        </section>

        <section
          className="account-panel account-panel--wide"
          aria-labelledby="contact-summary-title"
        >
          <div className="account-panel__heading">
            <div>
              <p className="account-eyebrow">پشتیبانی</p>
              <h2 id="contact-summary-title">درخواست‌های اخیر</h2>
            </div>
            <Link href="/account/contacts">مشاهده سابقه</Link>
          </div>
          {!contacts.ok ? (
            <ErrorState
              title="دریافت درخواست‌ها ممکن نشد"
              description="این خطا بر سایر بخش‌های حساب اثر ندارد. کمی بعد دوباره تلاش کنید."
            />
          ) : contacts.value.length ? (
            <ul className="account-compact-list">
              {contacts.value.map((contact) => (
                <li key={contact.id}>
                  <div>
                    <Link href={`/account/contacts/${contact.id}`}>
                      {contact.subject}
                    </Link>
                    <span>{formatAccountDate(contact.submittedAt)}</span>
                  </div>
                  <Badge>{learnerContactStatusLabels[contact.status]}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="درخواستی ثبت نشده است"
              description="در صورت نیاز می‌توانید از فرم تماس یک درخواست امن ثبت کنید."
              action={<Link href="/contact">ثبت درخواست تماس</Link>}
            />
          )}
        </section>
      </div>
    </div>
  );
}
