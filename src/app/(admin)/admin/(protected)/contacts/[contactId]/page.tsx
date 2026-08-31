import { notFound } from "next/navigation";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import {
  getAdminContactDetail,
  getEligibleContactAssignees,
} from "@/features/contact/infrastructure/queries";
import { ContactAdminControls } from "@/features/contact/presentation/admin-controls";
import { contactIdSchema } from "@/features/contact/domain/validation";
import {
  contactMethodLabels,
  contactPriorityLabels,
  contactStatusLabels,
} from "@/features/contact/presentation/labels";

export const dynamic = "force-dynamic";

const show = (value: string | null | undefined) => value || "—";

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ contactId: string }>;
}) {
  const context = await requireAdminRoutePermission("contacts.view");
  const { contactId } = await params;
  if (!contactIdSchema.safeParse(contactId).success) notFound();
  const [contact, assignees] = await Promise.all([
    getAdminContactDetail(contactId),
    getEligibleContactAssignees(),
  ]);
  if (!contact) notFound();
  return (
    <section className="admin-page contact-admin-detail">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">جزئیات درخواست</p>
          <h1>{contact.subject}</h1>
          <p>
            <bdi dir="ltr">{contact.id}</bdi>
          </p>
        </div>
        <span className={`contact-status is-${contact.status.toLowerCase()}`}>
          {contactStatusLabels[contact.status]}
        </span>
      </header>
      <section className="admin-panel" aria-labelledby="contact-personal-data">
        <h2 id="contact-personal-data">اطلاعات تماس و درخواست</h2>
        <dl className="contact-detail-grid">
          <div>
            <dt>نام</dt>
            <dd>{contact.fullName}</dd>
          </div>
          <div>
            <dt>موبایل</dt>
            <dd>
              <bdi dir="ltr">
                {formatPhoneForAuthorizedAdmin(contact.normalizedPhoneNumber)}
              </bdi>
            </dd>
          </div>
          <div>
            <dt>ایمیل</dt>
            <dd>
              <bdi dir="ltr">{show(contact.normalizedEmail)}</bdi>
            </dd>
          </div>
          <div>
            <dt>روش ترجیحی</dt>
            <dd>{contactMethodLabels[contact.preferredContactMethod]}</dd>
          </div>
          <div>
            <dt>اولویت</dt>
            <dd>{contactPriorityLabels[contact.priority]}</dd>
          </div>
          <div>
            <dt>مسئول</dt>
            <dd>
              {contact.assignedToUser
                ? getUserDisplayName(
                    contact.assignedToUser.profile,
                    formatPhoneForAuthorizedAdmin(
                      contact.assignedToUser.phoneNumber,
                    ),
                  )
                : "بدون مسئول"}
            </dd>
          </div>
          <div>
            <dt>دوره</dt>
            <dd>
              {contact.course?.title ?? show(contact.courseTitleSnapshot)}
            </dd>
          </div>
          <div>
            <dt>مبدأ</dt>
            <dd>
              <bdi dir="ltr">{contact.sourcePage}</bdi>
            </dd>
          </div>
          <div>
            <dt>فرستنده</dt>
            <dd>
              {contact.user ? `کاربر فعال: ${contact.user.status}` : "مهمان"}
            </dd>
          </div>
          <div>
            <dt>زمان ثبت</dt>
            <dd>
              <time dateTime={contact.submittedAt.toISOString()}>
                {contact.submittedAt.toLocaleString("fa-IR")}
              </time>
            </dd>
          </div>
        </dl>
        <h3>متن پیام</h3>
        <p className="contact-message">{contact.message}</p>
      </section>
      <section className="admin-panel" aria-labelledby="contact-attribution">
        <h2 id="contact-attribution">انتساب ورودی</h2>
        <dl className="contact-detail-grid">
          <div>
            <dt>utm_source</dt>
            <dd>{show(contact.utmSource)}</dd>
          </div>
          <div>
            <dt>utm_medium</dt>
            <dd>{show(contact.utmMedium)}</dd>
          </div>
          <div>
            <dt>utm_campaign</dt>
            <dd>{show(contact.utmCampaign)}</dd>
          </div>
          <div>
            <dt>utm_term</dt>
            <dd>{show(contact.utmTerm)}</dd>
          </div>
          <div>
            <dt>utm_content</dt>
            <dd>{show(contact.utmContent)}</dd>
          </div>
        </dl>
      </section>
      {context.permissions.has("contacts.update") ? (
        <section
          className="admin-panel"
          aria-labelledby="contact-workflow-controls"
        >
          <h2 id="contact-workflow-controls">اقدامات پیگیری</h2>
          <ContactAdminControls
            contactId={contact.id}
            status={contact.status}
            priority={contact.priority}
            assignedToUserId={contact.assignedToUserId}
            assignees={assignees}
          />
        </section>
      ) : null}
      <section className="admin-panel" aria-labelledby="contact-notes">
        <h2 id="contact-notes">یادداشت‌های داخلی</h2>
        {contact.internalNotes.length ? (
          <ol className="contact-history">
            {contact.internalNotes.map((note) => (
              <li key={note.id}>
                <p className="contact-message">{note.content}</p>
                <small>
                  {note.authorLabelSnapshot} ·{" "}
                  {note.createdAt.toLocaleString("fa-IR")}
                </small>
              </li>
            ))}
          </ol>
        ) : (
          <p>یادداشتی ثبت نشده است.</p>
        )}
      </section>
      <section className="admin-panel" aria-labelledby="contact-status-history">
        <h2 id="contact-status-history">تاریخچه وضعیت</h2>
        <ol className="contact-history">
          {contact.statusHistory.map((item) => (
            <li key={item.id}>
              {item.previousStatus
                ? `${contactStatusLabels[item.previousStatus]} ← `
                : "ایجاد ← "}
              {contactStatusLabels[item.newStatus]}
              <small>
                {item.actorLabelSnapshot ?? "سامانه"} ·{" "}
                {item.createdAt.toLocaleString("fa-IR")}
              </small>
            </li>
          ))}
        </ol>
      </section>
      <section
        className="admin-panel"
        aria-labelledby="contact-assignment-history"
      >
        <h2 id="contact-assignment-history">تاریخچه مسئول پیگیری</h2>
        {contact.assignmentHistory.length ? (
          <ol className="contact-history">
            {contact.assignmentHistory.map((item) => (
              <li key={item.id}>
                {item.previousAssigneeLabelSnapshot ?? "بدون مسئول"} ←{" "}
                {item.newAssigneeLabelSnapshot ?? "بدون مسئول"}
                <small>
                  {item.actorLabelSnapshot} ·{" "}
                  {item.createdAt.toLocaleString("fa-IR")}
                </small>
              </li>
            ))}
          </ol>
        ) : (
          <p>تغییر مسئولی ثبت نشده است.</p>
        )}
      </section>
    </section>
  );
}
