import Image from "next/image";
import Link from "next/link";

import { Checkbox, Input, Textarea } from "@/components/ui";
import { getEnvironment } from "@/config/env";
import { formatMediaMegabytes } from "@/config/media-upload";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { parseSearchParams } from "@/features/catalog/domain/filters";
import { ActionForm } from "@/features/catalog/presentation/action-form";
import { Pagination } from "@/features/catalog/presentation/pagination";
import {
  bulkDeleteMediaAction,
  deleteMediaAction,
  updateMediaAction,
} from "@/features/media/application/actions";
import {
  formatMediaDate,
  formatMediaFileSize,
  mediaLibraryFilterSchema,
  mediaStatusLabels,
  totalMediaReferences,
} from "@/features/media/domain/library";
import {
  getMediaAssetDetail,
  getMediaLibraryPage,
  scanMediaStorageOrphans,
} from "@/features/media/infrastructure/library";
import { getMediaStorage } from "@/features/media/infrastructure/storage";
import {
  CopyMediaUrlButton,
  MediaDetailDialog,
} from "@/features/media/presentation/media-library-controls";
import { MediaUploadForm } from "@/features/media/presentation/media-upload-form";

function urlWith(
  current: URLSearchParams,
  changes: Record<string, string | undefined>,
) {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined) next.delete(key);
    else next.set(key, value);
  }
  return `?${next.toString()}`;
}

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireAdminRoutePermission("media.view");
  const raw = await searchParams;
  const parsed = parseSearchParams(raw);
  const filters = mediaLibraryFilterSchema.parse(parsed);
  const params = new URLSearchParams(parsed as Record<string, string>);
  const [result, storageAvailable, detail, orphans] = await Promise.all([
    getMediaLibraryPage(filters),
    getMediaStorage().available(),
    filters.asset ? getMediaAssetDetail(filters.asset) : null,
    filters.integrity === "scan" ? scanMediaStorageOrphans() : undefined,
  ]);
  const canUpload = context.permissions.has("media.upload");
  const canDelete = context.permissions.has("media.delete");

  return (
    <section className="admin-page media-library">
      <header className="admin-page-heading media-library-heading">
        <div>
          <p className="admin-eyebrow">کتابخانه رسانه</p>
          <h1>رسانه‌ها</h1>
          <p>مدیریت امن تصاویر بارگذاری‌شده روی فضای ذخیره‌سازی پایدار.</p>
        </div>
        {canUpload ? (
          <a
            className="ui-button ui-button--primary ui-button--medium"
            href="#media-upload"
          >
            بارگذاری فایل
          </a>
        ) : null}
      </header>

      <div className="media-storage-summary" aria-label="خلاصه فضای رسانه">
        <div>
          <span>فایل‌های ثبت‌شده</span>
          <strong>
            {new Intl.NumberFormat("fa-IR").format(result.storedCount)}
          </strong>
        </div>
        <div>
          <span>حجم رسانه ثبت‌شده</span>
          <strong>{formatMediaFileSize(result.storedBytes)}</strong>
        </div>
        <div>
          <span>وضعیت فضای ذخیره‌سازی</span>
          <strong className={storageAvailable ? "is-ready" : "is-missing"}>
            {storageAvailable ? "در دسترس" : "در دسترس نیست"}
          </strong>
        </div>
      </div>

      {canUpload ? (
        <MediaUploadForm
          enabled={storageAvailable}
          maximumMegabytes={formatMediaMegabytes(
            getEnvironment().media.maxFileSizeBytes,
          )}
        />
      ) : null}

      <form className="media-library-filters" method="get">
        <label className="media-filter-search">
          جستجو
          <input
            className="ui-input"
            defaultValue={filters.q}
            name="q"
            placeholder="جستجو در نام، متن جایگزین یا نوع فایل…"
          />
        </label>
        <label>
          نوع فایل
          <select className="ui-select" defaultValue={filters.type} name="type">
            <option value="ALL">همه تصاویر</option>
            <option value="JPEG">JPEG</option>
            <option value="PNG">PNG</option>
            <option value="WEBP">WebP</option>
          </select>
        </label>
        <label>
          وضعیت
          <select
            className="ui-select"
            defaultValue={filters.status}
            name="status"
          >
            <option value="ALL">همه وضعیت‌ها</option>
            <option value="READY">آماده</option>
            <option value="DRAFT">پیش‌نویس</option>
            <option value="ARCHIVED">آرشیو</option>
          </select>
        </label>
        <label>
          استفاده
          <select
            className="ui-select"
            defaultValue={filters.usage}
            name="usage"
          >
            <option value="ALL">همه</option>
            <option value="USED">استفاده‌شده</option>
            <option value="UNUSED">بدون استفاده</option>
          </select>
        </label>
        <label>
          مرتب‌سازی
          <select className="ui-select" defaultValue={filters.sort} name="sort">
            <option value="newest">جدیدترین</option>
            <option value="oldest">قدیمی‌ترین</option>
            <option value="name">نام فایل</option>
            <option value="size">حجم</option>
          </select>
        </label>
        <input name="view" type="hidden" value={filters.view} />
        <button className="ui-button ui-button--secondary ui-button--small">
          اعمال فیلتر
        </button>
      </form>

      <div className="media-library-toolbar">
        <p>{new Intl.NumberFormat("fa-IR").format(result.total)} نتیجه</p>
        <div className="media-view-switch" aria-label="نوع نمایش">
          <Link
            aria-current={filters.view === "grid" ? "page" : undefined}
            href={urlWith(params, {
              view: "grid",
              page: "1",
              asset: undefined,
            })}
          >
            شبکه‌ای
          </Link>
          <Link
            aria-current={filters.view === "list" ? "page" : undefined}
            href={urlWith(params, {
              view: "list",
              page: "1",
              asset: undefined,
            })}
          >
            فهرست
          </Link>
        </div>
      </div>

      {result.items.length ? (
        <ActionForm
          action={bulkDeleteMediaAction}
          className="media-bulk-form"
          confirmMessage="فایل‌های انتخاب‌شده حذف شوند؟ فایل‌های در حال استفاده حذف نخواهند شد. این عملیات برای فایل‌های حذف‌شده قابل بازگشت نیست."
        >
          {canDelete ? (
            <div className="media-bulk-actions">
              <span>برای حذف گروهی، فایل‌ها را انتخاب کنید.</span>
              <button className="ui-button ui-button--danger ui-button--small">
                حذف انتخاب‌شده‌ها
              </button>
            </div>
          ) : null}
          {filters.view === "grid" ? (
            <div className="media-grid">
              {result.items.map((asset) => {
                const references = totalMediaReferences(asset._count);
                return (
                  <article className="media-card" key={asset.id}>
                    {canDelete ? (
                      <label className="media-select-control">
                        <input
                          name="assetIds"
                          type="checkbox"
                          value={asset.id}
                        />
                        <span className="ui-visually-hidden">
                          انتخاب {asset.fileName}
                        </span>
                      </label>
                    ) : null}
                    <Link
                      className="media-card-link"
                      href={urlWith(params, { asset: asset.id })}
                    >
                      <span className="media-card-preview">
                        <Image
                          alt={asset.isDecorative ? "" : (asset.altText ?? "")}
                          fill
                          sizes="(max-width: 480px) 50vw, (max-width: 1024px) 25vw, 220px"
                          src={asset.publicUrl}
                          unoptimized
                        />
                      </span>
                      <span className="media-card-body">
                        <strong title={asset.fileName}>{asset.fileName}</strong>
                        <span>
                          {asset.mimeType.replace("image/", "").toUpperCase()} ·{" "}
                          {formatMediaFileSize(asset.fileSize)}
                        </span>
                        <span>
                          {references
                            ? `${references} استفاده`
                            : "بدون استفاده"}
                        </span>
                      </span>
                    </Link>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="media-list-scroll">
              <table className="media-list">
                <thead>
                  <tr>
                    <th>انتخاب</th>
                    <th>پیش‌نمایش</th>
                    <th>نام فایل</th>
                    <th>نوع</th>
                    <th>حجم</th>
                    <th>ابعاد</th>
                    <th>وضعیت</th>
                    <th>استفاده</th>
                    <th>تاریخ</th>
                  </tr>
                </thead>
                <tbody>
                  {result.items.map((asset) => {
                    const references = totalMediaReferences(asset._count);
                    return (
                      <tr key={asset.id}>
                        <td>
                          {canDelete ? (
                            <input
                              aria-label={`انتخاب ${asset.fileName}`}
                              name="assetIds"
                              type="checkbox"
                              value={asset.id}
                            />
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>
                          <Image
                            alt=""
                            height={48}
                            src={asset.publicUrl}
                            unoptimized
                            width={48}
                          />
                        </td>
                        <td>
                          <Link href={urlWith(params, { asset: asset.id })}>
                            {asset.fileName}
                          </Link>
                        </td>
                        <td>
                          {asset.mimeType.replace("image/", "").toUpperCase()}
                        </td>
                        <td>{formatMediaFileSize(asset.fileSize)}</td>
                        <td>
                          <bdi dir="ltr">
                            {asset.width}×{asset.height}
                          </bdi>
                        </td>
                        <td>{mediaStatusLabels[asset.status]}</td>
                        <td>{references || "بدون استفاده"}</td>
                        <td>{formatMediaDate(asset.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </ActionForm>
      ) : (
        <div className="catalog-empty media-library-empty">
          <h2>هنوز فایلی بارگذاری نشده است.</h2>
          <p>فیلترها را تغییر دهید یا نخستین تصویر را بارگذاری کنید.</p>
          {canUpload ? (
            <a className="ui-button ui-button--primary" href="#media-upload">
              بارگذاری اولین فایل
            </a>
          ) : null}
        </div>
      )}

      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        params={params}
      />

      <section className="media-integrity-panel">
        <div>
          <h2>یکپارچگی فضای ذخیره‌سازی</h2>
          <p>اسکن فقط با درخواست شما و فقط در ریشه رسانه اجرا می‌شود.</p>
        </div>
        <Link
          className="ui-button ui-button--outline ui-button--small"
          href={urlWith(params, { integrity: "scan", asset: undefined })}
        >
          بررسی فایل‌های بدون رکورد
        </Link>
        {orphans === null ? (
          <p role="status">اسکن فایل برای این ارائه‌دهنده پشتیبانی نمی‌شود.</p>
        ) : orphans ? (
          <div className="media-orphan-report" role="status">
            <strong>{orphans.length} فایل بدون رکورد پیدا شد.</strong>
            {orphans.length ? (
              <ul>
                {orphans.slice(0, 100).map((key) => (
                  <li key={key}>
                    <bdi dir="ltr">{key}</bdi>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </section>

      {detail ? (
        <MediaDetailDialog
          closeHref={urlWith(params, { asset: undefined })}
          label={`جزئیات ${detail.fileName}`}
        >
          <header>
            <div>
              <p className="admin-eyebrow">جزئیات رسانه</p>
              <h2>{detail.fileName}</h2>
            </div>
            <Link
              className="ui-button ui-button--ghost ui-button--small"
              href={urlWith(params, { asset: undefined })}
            >
              بستن
            </Link>
          </header>
          <div className="media-detail-preview">
            <Image
              alt={detail.isDecorative ? "" : (detail.altText ?? "")}
              fill
              sizes="(max-width: 768px) 100vw, 520px"
              src={detail.publicUrl}
              unoptimized
            />
          </div>
          {detail.fileExists === false ? (
            <p className="catalog-message is-error" role="alert">
              فایل روی فضای ذخیره‌سازی پیدا نشد. رکورد پایگاه داده بدون اقدام
              خودکار حفظ شده است.
            </p>
          ) : null}
          <dl className="media-detail-facts">
            <div>
              <dt>نوع فایل</dt>
              <dd>{detail.mimeType}</dd>
            </div>
            <div>
              <dt>حجم</dt>
              <dd>{formatMediaFileSize(detail.fileSize)}</dd>
            </div>
            <div>
              <dt>ابعاد</dt>
              <dd>
                <bdi dir="ltr">
                  {detail.width}×{detail.height}
                </bdi>
              </dd>
            </div>
            <div>
              <dt>وضعیت</dt>
              <dd>{mediaStatusLabels[detail.status]}</dd>
            </div>
            <div>
              <dt>تاریخ بارگذاری</dt>
              <dd>{formatMediaDate(detail.createdAt)}</dd>
            </div>
            <div>
              <dt>تصویر تزئینی</dt>
              <dd>{detail.isDecorative ? "بله" : "خیر"}</dd>
            </div>
          </dl>
          <div className="media-detail-actions">
            <CopyMediaUrlButton value={detail.publicUrl} />
            <a
              className="ui-button ui-button--outline ui-button--small"
              href={`/admin/media/${detail.id}/download`}
            >
              دانلود
            </a>
          </div>
          <section className="media-usage">
            <h3>استفاده در سایت</h3>
            {detail.usage.length ? (
              <ul>
                {detail.usage.map((usage) => (
                  <li key={usage.key}>
                    <span>{usage.type}</span>
                    <Link href={usage.href}>{usage.title}</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p>این فایل در حال حاضر استفاده نشده است.</p>
            )}
          </section>
          {canUpload ? (
            <ActionForm
              action={updateMediaAction}
              className="media-detail-form"
            >
              <input name="id" type="hidden" value={detail.id} />
              <Input
                defaultValue={detail.fileName}
                label="نام نمایشی فایل"
                maxLength={240}
                name="fileName"
                required
              />
              <Input
                defaultValue={detail.altText ?? ""}
                label="متن جایگزین"
                maxLength={320}
                name="altText"
              />
              <Textarea
                defaultValue={detail.caption ?? ""}
                label="توضیح"
                maxLength={500}
                name="caption"
              />
              <Checkbox
                defaultChecked={detail.isDecorative}
                label="تصویر صرفاً تزئینی است"
                name="isDecorative"
              />
              <button className="ui-button ui-button--primary ui-button--small">
                ذخیره اطلاعات
              </button>
            </ActionForm>
          ) : null}
          {canDelete ? (
            <ActionForm
              action={deleteMediaAction}
              className="media-detail-delete"
              confirmMessage={`آیا از حذف «${detail.fileName}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`}
            >
              <input name="id" type="hidden" value={detail.id} />
              <button
                className="ui-button ui-button--danger ui-button--small"
                disabled={detail.usage.length > 0}
              >
                حذف فایل
              </button>
              {detail.usage.length ? (
                <p>حذف تا زمانی که فایل در سایت استفاده می‌شود مسدود است.</p>
              ) : null}
            </ActionForm>
          ) : null}
        </MediaDetailDialog>
      ) : null}
    </section>
  );
}
