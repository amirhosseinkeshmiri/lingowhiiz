import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { ActionForm } from "@/features/catalog/presentation/action-form";
import { parseSearchParams } from "@/features/catalog/domain/filters";
import { Pagination } from "@/features/catalog/presentation/pagination";
import { tehranMinute } from "@/features/crm/domain";
import { CopyMediaUrlButton } from "@/features/media/presentation/media-library-controls";
import { formatFinanceDate } from "@/features/payments/domain/finance-presentation";
import { archiveCampaign, saveCampaign } from "./actions";
import {
  campaignStatuses,
  contentFields,
  contentKeys,
  getScheduleState,
  heroPreviewPath,
  publicationLabels,
  scheduleLabels,
  scheduleStates,
} from "./domain";
import { HeroPicker } from "./hero-picker";
import {
  campaignFilters,
  campaignUrl,
  getCampaign,
  listCampaigns,
} from "./queries";

export type CampaignSearch = Record<string, string | string[] | undefined>;

function ArchiveButton({ id }: { id: string }) {
  return (
    <ActionForm
      action={archiveCampaign.bind(null, id)}
      className="campaign-archive"
      confirmMessage="این کمپین آرشیو شود؟ بازگردانی در این پنل امکان‌پذیر نیست."
    >
      <button className="ui-button ui-button--outline ui-button--small">
        آرشیو
      </button>
    </ActionForm>
  );
}

export async function CampaignList({
  searchParams,
}: {
  searchParams: Promise<CampaignSearch>;
}) {
  const actor = await requireAdminRoutePermission("campaigns.view");
  const filters = campaignFilters.parse(parseSearchParams(await searchParams));
  const now = new Date();
  const result = await listCampaigns(filters, now);
  const canManage = actor.permissions.has("campaigns.manage");
  const { q, schedule, status } = filters;
  return (
    <section className="admin-page campaign-admin" dir="rtl">
      <header className="admin-page-heading">
        <div>
          <h1>کمپین‌ها</h1>
          <p>زمان‌بندی، محتوا و وضعیت انتشار کمپین‌ها را مدیریت کنید.</p>
        </div>
        {canManage ? (
          <Link
            className="ui-button ui-button--primary ui-button--medium"
            href="/admin/campaigns/new"
          >
            کمپین جدید
          </Link>
        ) : null}
      </header>
      <form className="admin-panel campaign-grid">
        <label>
          نام یا اسلاگ
          <input
            className="ui-input"
            name="q"
            maxLength={120}
            defaultValue={q}
          />
        </label>
        <label>
          وضعیت انتشار
          <select className="ui-select" name="status" defaultValue={status}>
            <option value="">همه</option>
            {campaignStatuses.map((value) => (
              <option key={value} value={value}>
                {publicationLabels[value]}
              </option>
            ))}
          </select>
        </label>
        <label>
          زمان‌بندی
          <select className="ui-select" name="schedule" defaultValue={schedule}>
            <option value="">همه</option>
            {scheduleStates.map((value) => (
              <option key={value} value={value}>
                {scheduleLabels[value]}
              </option>
            ))}
          </select>
        </label>
        <button className="ui-button ui-button--primary ui-button--medium">
          اعمال فیلتر
        </button>
      </form>
      <p>صفحه عمومی در بازه زمانی کمپین منتشرشده در دسترس است.</p>
      {!result.items.length ? (
        <p className="admin-panel">کمپینی یافت نشد.</p>
      ) : null}
      {result.items.map((item) => {
        const state = getScheduleState(item.startsAt, item.endsAt, now);
        return (
          <article className="admin-panel" key={item.id}>
            <h2>
              <Link href={`/admin/campaigns/${item.id}`}>
                {item.internalName}
              </Link>
            </h2>
            <bdi dir="ltr">{item.slug}</bdi>
            <dl className="campaign-grid">
              <div>
                <dt>انتشار</dt>
                <dd>{publicationLabels[item.publicationStatus]}</dd>
              </div>
              <div>
                <dt>زمان‌بندی</dt>
                <dd>{state ? scheduleLabels[state] : "تعیین نشده"}</dd>
              </div>
              <div>
                <dt>شروع</dt>
                <dd>{formatFinanceDate(item.startsAt)}</dd>
              </div>
              <div>
                <dt>پایان</dt>
                <dd>{formatFinanceDate(item.endsAt)}</dd>
              </div>
              <div>
                <dt>شرکت‌کنندگان</dt>
                <dd>{item._count.submissions.toLocaleString("fa-IR")}</dd>
              </div>
              <div>
                <dt>درخواست‌های جدید</dt>
                <dd>{item.newCount.toLocaleString("fa-IR")}</dd>
              </div>
              <div>
                <dt>آخرین ویرایش</dt>
                <dd>{formatFinanceDate(item.updatedAt)}</dd>
              </div>
            </dl>
            <div className="campaign-actions">
              <Link href={`/admin/campaigns/${item.id}`}>
                {canManage && item.publicationStatus !== "ARCHIVED"
                  ? "ویرایش"
                  : "مشاهده"}
              </Link>
              <CopyMediaUrlButton value={campaignUrl(item.slug)} />
              {canManage && item.publicationStatus !== "ARCHIVED" ? (
                <ArchiveButton id={item.id} />
              ) : null}
            </div>
          </article>
        );
      })}
      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        params={new URLSearchParams({ q, schedule, status })}
      />
    </section>
  );
}

export async function CampaignEditor({ id }: { id?: string }) {
  const actor = await requireAdminRoutePermission("campaigns.view");
  const canManage = actor.permissions.has("campaigns.manage");
  if (!id && !canManage) redirect("/admin/unauthorized");
  if (id && !z.uuid().safeParse(id).success) notFound();
  const campaign = id ? await getCampaign(id) : null;
  if (id && !campaign) notFound();
  const editable = canManage && campaign?.publicationStatus !== "ARCHIVED";
  const canBrowse = actor.permissions.has("media.view");
  const fixedSlug = Boolean(
    campaign?.publishedAt || campaign?.publicationStatus === "PUBLISHED",
  );
  const hero = (asset: NonNullable<typeof campaign>["desktopHeroMedia"]) =>
    asset
      ? {
          id: asset.id,
          fileName: canBrowse ? asset.fileName : "تصویر انتخاب شده است.",
          preview: canBrowse ? heroPreviewPath(asset.storageKey) : "",
        }
      : null;
  const fields = (keys: typeof contentKeys) =>
    keys.map((key) => {
      const [label, maxLength] = contentFields[key];
      return (
        <label key={key}>
          {label}
          {maxLength >= 500 ? (
            <textarea
              className="ui-textarea"
              name={key}
              maxLength={maxLength}
              defaultValue={campaign?.[key] ?? ""}
              rows={3}
            />
          ) : (
            <input
              className="ui-input"
              name={key}
              maxLength={maxLength}
              defaultValue={campaign?.[key] ?? ""}
            />
          )}
        </label>
      );
    });
  return (
    <section className="admin-page campaign-admin" dir="rtl">
      <header className="admin-page-heading">
        <div>
          <Link href="/admin/campaigns">بازگشت به کمپین‌ها</Link>
          <h1>{campaign?.internalName ?? "کمپین جدید"}</h1>
          {campaign ? (
            <p>{publicationLabels[campaign.publicationStatus]}</p>
          ) : null}
        </div>
      </header>
      {campaign ? (
        <section className="admin-panel">
          <label>
            نشانی صفحه عمومی
            <input
              className="ui-input"
              dir="ltr"
              readOnly
              value={campaignUrl(campaign.slug)}
            />
          </label>
          <CopyMediaUrlButton value={campaignUrl(campaign.slug)} />
          <p>صفحه عمومی در بازه زمانی کمپین منتشرشده در دسترس است.</p>
        </section>
      ) : null}
      <ActionForm action={saveCampaign.bind(null, id ?? null)}>
        <input
          type="hidden"
          name="version"
          value={campaign?.updatedAt.toISOString() ?? ""}
        />
        <fieldset disabled={!editable} className="catalog-editor">
          <section
            className="catalog-editor__section campaign-grid"
            aria-label="اطلاعات عمومی"
          >
            <label>
              نام داخلی
              <input
                className="ui-input"
                name="internalName"
                defaultValue={campaign?.internalName ?? ""}
                maxLength={160}
                required
              />
            </label>
            <label>
              اسلاگ
              <input
                className="ui-input"
                name="slug"
                dir="ltr"
                defaultValue={campaign?.slug ?? ""}
                maxLength={120}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                readOnly={fixedSlug}
                required
              />
            </label>
          </section>
          <section className="catalog-editor__section">
            <h2>زمان‌بندی به وقت تهران</h2>
            <div className="campaign-grid">
              <label>
                تاریخ و ساعت شروع
                <input
                  className="ui-input"
                  name="startsAt"
                  type="datetime-local"
                  dir="ltr"
                  defaultValue={
                    campaign?.startsAt ? tehranMinute(campaign.startsAt) : ""
                  }
                />
              </label>
              <label>
                تاریخ و ساعت پایان
                <input
                  className="ui-input"
                  name="endsAt"
                  type="datetime-local"
                  dir="ltr"
                  defaultValue={
                    campaign?.endsAt ? tehranMinute(campaign.endsAt) : ""
                  }
                />
              </label>
            </div>
          </section>
          <section className="catalog-editor__section">
            <h2>تصاویر کاور</h2>
            {!canBrowse ? (
              <p>برای مشاهده و تغییر تصویر، دسترسی رسانه لازم است.</p>
            ) : null}
            <div className="campaign-grid">
              <HeroPicker
                name="desktopHeroMediaId"
                label="تصویر دسکتاپ"
                initial={hero(campaign?.desktopHeroMedia ?? null)}
                editable={editable && canBrowse}
              />
              <HeroPicker
                name="mobileHeroMediaId"
                label="تصویر موبایل"
                initial={hero(campaign?.mobileHeroMedia ?? null)}
                editable={editable && canBrowse}
              />
            </div>
          </section>
          <section className="catalog-editor__section">
            <h2>محتوای صفحه</h2>
            <div className="campaign-grid">
              {fields(contentKeys.slice(0, 4))}
            </div>
          </section>
          <section className="catalog-editor__section">
            <h2>محتوای فرم</h2>
            <div className="campaign-grid">{fields(contentKeys.slice(4))}</div>
          </section>
          {editable ? (
            <div className="campaign-actions">
              <button
                className="ui-button ui-button--primary ui-button--medium"
                name="intent"
                value="save"
              >
                {campaign?.publicationStatus === "PUBLISHED"
                  ? "ذخیره تغییرات"
                  : "ذخیره پیش‌نویس"}
              </button>
              {campaign?.publicationStatus !== "PUBLISHED" ? (
                <button
                  className="ui-button ui-button--secondary ui-button--medium"
                  name="intent"
                  value="publish"
                >
                  انتشار کمپین
                </button>
              ) : null}
            </div>
          ) : null}
        </fieldset>
      </ActionForm>
      {campaign?.headline || campaign?.pageTitle ? (
        <aside className="admin-panel campaign-preview">
          <h2>پیش‌نمایش متن ذخیره‌شده</h2>
          <p>{campaign.pageTitle}</p>
          <h3>{campaign.headline}</h3>
          <p>{campaign.offerText}</p>
          <p>{campaign.description}</p>
          <p>
            {campaign.formTitle} {campaign.submitButtonText}
          </p>
        </aside>
      ) : null}
      {campaign && editable ? <ArchiveButton id={campaign.id} /> : null}
    </section>
  );
}
