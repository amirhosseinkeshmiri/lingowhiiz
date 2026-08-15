import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui";
import {
  contactMethodLabels,
  formatAccountDateTime,
  learnerContactStatusDescriptions,
  learnerContactStatusLabels,
} from "@/features/account/domain/presentation";
import { getLearnerContactDetail } from "@/features/account/infrastructure/queries";
import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { maskContactPhone } from "@/features/contact/domain/privacy";
import { NotFoundError } from "@/server/errors/app-error";

export const metadata: Metadata = { title: "جزئیات درخواست تماس" };

export default async function LearnerContactDetailPage({
  params,
}: {
  params: Promise<{ submissionId: string }>;
}) {
  const { submissionId } = await params;
  const user = await requireAuthenticatedUser(
    `/account/contacts/${submissionId}`,
  );
  const contact = await getLearnerContactDetail(submissionId, user.id).catch(
    (error: unknown) => {
      if (error instanceof NotFoundError) notFound();
      throw error;
    },
  );
  return (
    <article className="account-page account-detail">
      <Link className="account-back-link" href="/account/contacts">
        بازگشت به درخواست‌ها
      </Link>
      <header className="account-page__header">
        <div className="account-summary__row">
          <div>
            <p className="account-eyebrow">درخواست تماس</p>
            <h1>{contact.subject}</h1>
          </div>
          <Badge>{learnerContactStatusLabels[contact.status]}</Badge>
        </div>
        <p>{learnerContactStatusDescriptions[contact.status]}</p>
      </header>
      <dl className="account-detail-facts">
        <div>
          <dt>زمان ثبت</dt>
          <dd>{formatAccountDateTime(contact.submittedAt)}</dd>
        </div>
        <div>
          <dt>روش تماس ترجیحی</dt>
          <dd>{contactMethodLabels[contact.preferredContactMethod]}</dd>
        </div>
        <div>
          <dt>نام ثبت‌شده</dt>
          <dd>{contact.fullName}</dd>
        </div>
        <div>
          <dt>شماره ثبت‌شده</dt>
          <dd>
            <bdi dir="ltr">
              {maskContactPhone(contact.normalizedPhoneNumber)}
            </bdi>
          </dd>
        </div>
        {contact.normalizedEmail ? (
          <div>
            <dt>ایمیل ثبت‌شده</dt>
            <dd>
              <bdi dir="ltr">{contact.normalizedEmail}</bdi>
            </dd>
          </div>
        ) : null}
        {contact.courseTitleSnapshot ? (
          <div>
            <dt>دوره مرتبط هنگام ثبت</dt>
            <dd>{contact.courseTitleSnapshot}</dd>
          </div>
        ) : null}
      </dl>
      <section
        className="account-message"
        aria-labelledby="contact-message-title"
      >
        <h2 id="contact-message-title">متن درخواست شما</h2>
        <p>{contact.message}</p>
      </section>
    </article>
  );
}
