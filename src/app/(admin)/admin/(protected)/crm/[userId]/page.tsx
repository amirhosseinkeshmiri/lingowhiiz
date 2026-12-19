import Link from "next/link";
import { notFound } from "next/navigation";
import { getUserDisplayName } from "@/features/account/domain/identity";
import { boundedPage } from "@/features/account/domain/presentation";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { Pagination } from "@/features/catalog/presentation/pagination";
import { addInteraction } from "@/features/crm/actions";
import { tehranMinute, typeLabels, userIdSchema } from "@/features/crm/domain";
import { InteractionForm } from "@/features/crm/form";
import { CrmCampaignHistory } from "@/features/campaigns/crm";
import {
  contactScope,
  contactSelect,
  interactionSelect,
  pageSize,
  timelineOrder,
  withFollowUps,
} from "@/features/crm/queries";
import { contactName, ContactSummary } from "@/features/crm/summary";
import { formatFinanceDate } from "@/features/payments/domain/finance-presentation";
import { getPrisma } from "@/server/database/prisma";
import "../crm.css";

export default async function CrmContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ userId: string }>;
  searchParams: Promise<{ page?: string; campaignPage?: string }>;
}) {
  const actor = await requireAdminRoutePermission("crm.view");
  const { userId } = await params;
  if (!userIdSchema.safeParse(userId).success) notFound();
  const db = getPrisma();
  const row = await db.user.findFirst({
    where: { ...contactScope, id: userId },
    select: contactSelect,
  });
  if (!row) notFound();
  const pageCount = Math.max(
    1,
    Math.ceil(row._count.crmInteractions / pageSize),
  );
  const filters = await searchParams;
  const page = Math.min(pageCount, boundedPage(filters.page, pageCount));
  const [[contact], history] = await Promise.all([
    withFollowUps([row]),
    db.crmInteraction.findMany({
      where: { userId, user: { is: contactScope } },
      orderBy: timelineOrder,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: interactionSelect,
    }),
  ]);
  if (!contact) notFound();
  return (
    <section className="admin-page crm-page">
      <header className="admin-page-heading">
        <div>
          <Link href="/admin/crm">بازگشت به مخاطبان</Link>
          <h1>{contactName(contact)}</h1>
        </div>
      </header>
      <section className="admin-panel">
        <ContactSummary contact={contact} />
      </section>
      <CrmCampaignHistory
        phone={contact.phoneNumber}
        page={boundedPage(filters.campaignPage)}
        canManage={actor.permissions.has("crm.manage")}
      />
      {actor.permissions.has("crm.manage") ? (
        <section className="admin-panel">
          <h2>افزودن ارتباط</h2>
          <InteractionForm
            action={addInteraction.bind(null, userId)}
            now={tehranMinute(new Date())}
          />
        </section>
      ) : null}
      <section className="admin-panel">
        <h2>سوابق ارتباط</h2>
        {!history.length ? <p>هنوز ارتباطی ثبت نشده است.</p> : null}
        <ol className="crm-timeline">
          {history.map((item) => (
            <li key={item.id}>
              <h3>
                {typeLabels[item.type]}
                {item.subject ? ` · ${item.subject}` : ""}
              </h3>
              <p>تاریخ ارتباط {formatFinanceDate(item.occurredAt)}</p>
              <p className="crm-description">{item.description}</p>
              {item.followUpAt ? (
                <p>پیگیری بعدی {formatFinanceDate(item.followUpAt)}</p>
              ) : null}
              <small>
                ثبت‌کننده {getUserDisplayName(item.createdBy.profile)} · ثبت در
                سامانه {formatFinanceDate(item.createdAt)}
              </small>
            </li>
          ))}
        </ol>
        <Pagination
          page={page}
          pageCount={pageCount}
          params={new URLSearchParams()}
        />
      </section>
    </section>
  );
}
