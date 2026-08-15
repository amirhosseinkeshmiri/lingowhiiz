import type { Metadata } from "next";
import Link from "next/link";

import { Badge, EmptyState } from "@/components/ui";
import {
  boundedPage,
  contactMethodLabels,
  formatAccountDate,
  learnerContactStatusLabels,
} from "@/features/account/domain/presentation";
import { getLearnerContacts } from "@/features/account/infrastructure/queries";
import { AccountPagination } from "@/features/account/presentation/account-pagination";
import { requireAuthenticatedUser } from "@/features/auth/application/session";

export const metadata: Metadata = { title: "درخواست‌های تماس" };

export default async function LearnerContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await requireAuthenticatedUser("/account/contacts");
  const contacts = await getLearnerContacts(
    user.id,
    boundedPage((await searchParams).page),
  );
  return (
    <div className="account-page">
      <header className="account-page__header">
        <p className="account-eyebrow">پیگیری شخصی</p>
        <h1>درخواست‌های تماس</h1>
        <p>
          فقط درخواست‌هایی نمایش داده می‌شوند که هنگام ورود به همین حساب ثبت
          کرده‌اید.
        </p>
      </header>
      {contacts.items.length ? (
        <ol className="account-history-list">
          {contacts.items.map((item) => (
            <li key={item.id}>
              <div className="account-history-list__main">
                <div className="account-summary__row">
                  <h2>
                    <Link href={`/account/contacts/${item.id}`}>
                      {item.subject}
                    </Link>
                  </h2>
                  <Badge>{learnerContactStatusLabels[item.status]}</Badge>
                </div>
                <p>{formatAccountDate(item.submittedAt)}</p>
                <p>
                  روش تماس ترجیحی:{" "}
                  {contactMethodLabels[item.preferredContactMethod]}
                  {item.courseTitleSnapshot
                    ? ` · ${item.courseTitleSnapshot}`
                    : ""}
                </p>
              </div>
              <div className="account-history-list__action">
                <Link
                  className="ui-button ui-button--outline ui-button--medium"
                  href={`/account/contacts/${item.id}`}
                >
                  مشاهده درخواست
                </Link>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState
          title="درخواستی در این حساب ثبت نشده است"
          description="درخواست‌های مهمان یا درخواست‌های حساب‌های دیگر به این سابقه افزوده نمی‌شوند."
          action={<Link href="/contact">ثبت درخواست تماس</Link>}
        />
      )}
      <AccountPagination page={contacts.page} pageCount={contacts.pageCount} />
    </div>
  );
}
