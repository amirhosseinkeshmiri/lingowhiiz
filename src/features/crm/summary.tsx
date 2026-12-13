import { getUserDisplayName } from "@/features/account/domain/identity";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { formatFinanceDate } from "@/features/payments/domain/finance-presentation";
import { statusLabels } from "./domain";
import type { Contact } from "./queries";

export function ContactSummary({ contact }: { contact: Contact }) {
  return (
    <dl className="crm-summary">
      <div>
        <dt>شماره موبایل</dt>
        <dd>
          <bdi dir="ltr">
            {formatPhoneForAuthorizedAdmin(contact.phoneNumber)}
          </bdi>
        </dd>
      </div>
      <div>
        <dt>وضعیت حساب</dt>
        <dd>{statusLabels[contact.status]}</dd>
      </div>
      <div>
        <dt>تاریخ ثبت‌نام</dt>
        <dd>{formatFinanceDate(contact.createdAt)}</dd>
      </div>
      <div>
        <dt>تعداد ارتباط‌ها</dt>
        <dd>
          <bdi>{contact._count.crmInteractions.toLocaleString("fa-IR")}</bdi>
        </dd>
      </div>
      <div>
        <dt>آخرین ارتباط</dt>
        <dd>
          {formatFinanceDate(contact.crmInteractions[0]?.occurredAt ?? null)}
        </dd>
      </div>
      <div>
        <dt>پیگیری بعدی</dt>
        <dd>{formatFinanceDate(contact.followUpAt)}</dd>
      </div>
    </dl>
  );
}

export function contactName(contact: Contact) {
  return getUserDisplayName(contact.profile, "نام ثبت نشده");
}
