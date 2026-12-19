import "server-only";

import Link from "next/link";
import { getPrisma } from "@/server/database/prisma";
import { normalizeIranianMobile } from "@/features/auth/domain/phone";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { formatFinanceDate } from "@/features/payments/domain/finance-presentation";
import { contactScope } from "@/features/crm/queries";
import { Pagination } from "@/features/catalog/presentation/pagination";
import { ActionForm } from "@/features/catalog/presentation/action-form";
import { markCampaignContacted } from "./crm-action";

const statusLabels = {
  NEW: "جدید",
  CONTACTED: "تماس گرفته شد",
  REGISTERED: "ثبت‌نام شد",
};
const selection = {
  id: true,
  firstName: true,
  lastName: true,
  createdAt: true,
  status: true,
  campaign: { select: { internalName: true } },
} as const;

export async function CrmCampaignHistory({
  phone,
  page,
  canManage,
  contactLink = false,
  entryId,
}: {
  phone: string;
  page: number;
  canManage: boolean;
  contactLink?: boolean;
  entryId?: string;
}) {
  const where = { normalizedPhoneNumber: phone };
  const db = getPrisma();
  const [total, contact] = await Promise.all([
    db.campaignSubmission.count({ where }),
    contactLink
      ? db.user.findFirst({
          where: { ...contactScope, phoneNumber: phone },
          select: { id: true },
        })
      : null,
  ]);
  if (!total) return null;
  const pageCount = Math.ceil(total / 25);
  const currentPage = Math.min(page, pageCount);
  const rows = await db.campaignSubmission.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 25,
    skip: (currentPage - 1) * 25,
    select: selection,
  });
  return (
    <section className="admin-panel">
      <h2>سوابق شرکت در کمپین‌ها</h2>
      {contactLink ? (
        <p>
          شماره موبایل{" "}
          <bdi dir="ltr">{formatPhoneForAuthorizedAdmin(phone)}</bdi>
        </p>
      ) : null}
      <p>شماره واردشده در فرم کمپین به‌صورت مستقل تأیید نشده است.</p>
      {contact ? (
        <Link href={`/admin/crm/${contact.id}`}>مشاهده مخاطب موجود</Link>
      ) : null}
      <ol className="crm-timeline">
        {rows.map((entry) => (
          <li key={entry.id}>
            <h3>ثبت فرم کمپین · {entry.campaign.internalName}</h3>
            <p>
              {entry.firstName} {entry.lastName} ·{" "}
              {formatFinanceDate(entry.createdAt)}
            </p>
            <p>{statusLabels[entry.status]}</p>
            {canManage && entry.status === "NEW" ? (
              <ActionForm action={markCampaignContacted.bind(null, entry.id)}>
                <button className="ui-button ui-button--outline ui-button--small">
                  ثبت تماس انجام‌شده
                </button>
              </ActionForm>
            ) : null}
          </li>
        ))}
      </ol>
      {contactLink ? (
        <Pagination
          page={currentPage}
          pageCount={pageCount}
          params={
            new URLSearchParams({
              entry: entryId ?? "",
            })
          }
        />
      ) : (
        <div className="catalog-pagination">
          {currentPage > 1 ? (
            <Link href={`?campaignPage=${currentPage - 1}`}>
              کمپین‌ها · صفحه قبل
            </Link>
          ) : null}
          {currentPage < pageCount ? (
            <Link href={`?campaignPage=${currentPage + 1}`}>
              کمپین‌ها · صفحه بعد
            </Link>
          ) : null}
        </div>
      )}
    </section>
  );
}

export async function CrmCampaignContacts({
  q,
  page,
}: {
  q: string;
  page: number;
}) {
  const phone = normalizeIranianMobile(q);
  const db = getPrisma();
  // Group by canonical mobile before pagination so each number is one contact.
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await db.$queryRaw<
    { id: string; phone: string; name: string; total: bigint }[]
  >`
    SELECT id, phone, name, COUNT(*) OVER () AS total FROM (
      SELECT DISTINCT ON ("normalizedPhoneNumber") "normalizedPhoneNumber" AS phone,
        id, "firstName" || ' ' || "lastName" AS name, "createdAt"
      FROM campaign_submissions
      WHERE (${q} = '' OR "normalizedPhoneNumber" = ${phone ?? ""}
        OR ("firstName" || ' ' || "lastName") ILIKE ${pattern})
      ORDER BY "normalizedPhoneNumber", "createdAt" DESC, id DESC
    ) AS contacts
    ORDER BY "createdAt" DESC, phone LIMIT 25 OFFSET ${(page - 1) * 25}
  `;
  return (
    <>
      {!rows.length ? <p>شرکت‌کننده‌ای یافت نشد.</p> : null}
      {rows.map((row) => (
        <article className="admin-panel" key={row.phone}>
          <h2>
            <Link href={`?entry=${row.id}`}>{row.name}</Link>
          </h2>
          <bdi dir="ltr">{formatPhoneForAuthorizedAdmin(row.phone)}</bdi>
        </article>
      ))}
      <Pagination
        page={page}
        pageCount={Math.ceil(Number(rows[0]?.total ?? 0n) / 25)}
        params={new URLSearchParams({ q })}
      />
    </>
  );
}
