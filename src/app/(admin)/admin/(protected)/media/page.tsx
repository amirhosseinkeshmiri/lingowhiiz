import { Checkbox, Input, Textarea } from "@/components/ui";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  deleteMediaAction,
  updateMediaAction,
  uploadMediaAction,
} from "@/features/media/application/actions";
import { ActionForm } from "@/features/catalog/presentation/action-form";
import { getPrisma } from "@/server/database/prisma";
export default async function MediaPage() {
  const context = await requireAdminRoutePermission("media.view");
  const media = await getPrisma().mediaAsset.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      _count: {
        select: {
          courseCovers: true,
          instructorProfiles: true,
          branchCovers: true,
          galleryItems: true,
        },
      },
    },
  });
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">رسانه توسعه</p>
          <h1>تصاویر</h1>
          <p>
            ذخیره محلی فقط برای توسعه است؛ تولید تا اتصال object storage عمداً
            fail-closed می‌ماند.
          </p>
        </div>
      </header>
      {context.permissions.has("media.upload") ? (
        <ActionForm action={uploadMediaAction} className="catalog-media-upload">
          <h2>بارگذاری تصویر</h2>
          <Input
            label="فایل JPEG، PNG یا WebP"
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
          />
          <Input label="متن جایگزین" name="altText" maxLength={320} />
          <Textarea label="توضیح تصویر" name="caption" maxLength={500} />
          <Checkbox label="تصویر صرفاً تزئینی است" name="isDecorative" />
          <button className="ui-button ui-button--primary ui-button--medium">
            بارگذاری امن
          </button>
        </ActionForm>
      ) : null}
      <div className="catalog-media-grid">
        {media.map((asset) => {
          const references = Object.values(asset._count).reduce(
            (sum, value) => sum + value,
            0,
          );
          return (
            <article key={asset.id}>
              <Image
                src={asset.publicUrl}
                width={asset.width}
                height={asset.height}
                alt={
                  asset.isDecorative
                    ? ""
                    : (asset.altText ?? "تصویر بدون متن جایگزین")
                }
              />
              <div>
                <h2>{asset.fileName}</h2>
                <p>
                  {asset.mimeType} · {asset.width}×{asset.height} ·{" "}
                  {asset.fileSize} بایت
                </p>
                <p>{references} استفاده</p>
                <ActionForm
                  action={updateMediaAction}
                  className="catalog-media-meta"
                >
                  <input type="hidden" name="id" value={asset.id} />
                  <Input
                    label="متن جایگزین"
                    name="altText"
                    defaultValue={asset.altText ?? ""}
                  />
                  <Textarea
                    label="توضیح"
                    name="caption"
                    defaultValue={asset.caption ?? ""}
                  />
                  <Checkbox
                    label="تزئینی"
                    name="isDecorative"
                    defaultChecked={asset.isDecorative}
                  />
                  <button className="ui-button ui-button--outline ui-button--small">
                    ذخیره metadata
                  </button>
                </ActionForm>
                {context.permissions.has("media.delete") && references === 0 ? (
                  <ActionForm
                    action={deleteMediaAction}
                    className="catalog-delete-form"
                  >
                    <input type="hidden" name="id" value={asset.id} />
                    <button className="ui-button ui-button--danger ui-button--small">
                      حذف فایل بدون استفاده
                    </button>
                  </ActionForm>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
      {media.length === 0 ? (
        <div className="catalog-empty">
          <h2>رسانه‌ای وجود ندارد</h2>
          <p>فقط تصاویر واقعی و مجاز را بارگذاری کنید.</p>
        </div>
      ) : null}
    </section>
  );
}
import Image from "next/image";
