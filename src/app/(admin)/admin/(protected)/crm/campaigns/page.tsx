import Link from "next/link";
import { z } from "zod";
import { getPrisma } from "@/server/database/prisma";
import { boundedPage } from "@/features/account/domain/presentation";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  CrmCampaignContacts,
  CrmCampaignHistory,
} from "@/features/campaigns/crm";
import "../crm.css";

export default async function CampaignCrmPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; entry?: string; page?: string }>;
}) {
  const actor = await requireAdminRoutePermission("crm.view");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const entryId = z.uuid().safeParse(params.entry);
  const entry = entryId.success
    ? await getPrisma().campaignSubmission.findUnique({
        where: { id: entryId.data },
        select: { normalizedPhoneNumber: true },
      })
    : null;
  const page = boundedPage(params.page);
  return (
    <section className="admin-page crm-page">
      <Link href="/admin/crm">بازگشت به مخاطبان</Link>
      <header className="admin-page-heading">
        <h1>شرکت‌کنندگان کمپین‌ها</h1>
      </header>
      <form className="admin-panel crm-filters">
        <label>
          نام یا شماره موبایل
          <input
            className="ui-input"
            name="q"
            maxLength={120}
            defaultValue={q}
          />
        </label>
        <button className="ui-button ui-button--primary ui-button--medium">
          جست‌وجو
        </button>
      </form>
      {entry && entryId.success ? (
        <>
          <Link href="/admin/crm/campaigns">همه شرکت‌کنندگان</Link>
          <CrmCampaignHistory
            phone={entry.normalizedPhoneNumber}
            entryId={entryId.data}
            page={page}
            canManage={actor.permissions.has("crm.manage")}
            contactLink
          />
        </>
      ) : (
        <CrmCampaignContacts q={q} page={page} />
      )}
    </section>
  );
}
