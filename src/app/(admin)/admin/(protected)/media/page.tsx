import Image from "next/image";

import { Checkbox, Input, Textarea } from "@/components/ui";
import { getEnvironment } from "@/config/env";
import { formatMediaMegabytes } from "@/config/media-upload";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  deleteMediaAction,
  updateMediaAction,
} from "@/features/media/application/actions";
import { MediaUploadForm } from "@/features/media/presentation/media-upload-form";
import { getMediaStorage } from "@/features/media/infrastructure/storage";
import { ActionForm } from "@/features/catalog/presentation/action-form";
import { getPrisma } from "@/server/database/prisma";
export default async function MediaPage() {
  const context = await requireAdminRoutePermission("media.view");
  const mediaEnvironment = getEnvironment().media;
  const storageAvailable = await getMediaStorage().available();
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
          placementQuestions: true,
          placementVersionQuestions: true,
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
          <p>فایل‌های تصویر در فضای ذخیره‌سازی پایدار سرور نگهداری می‌شوند.</p>
        </div>
      </header>
      {context.permissions.has("media.upload") ? (
        <MediaUploadForm
          enabled={storageAvailable}
          maximumMegabytes={formatMediaMegabytes(
            mediaEnvironment.maxFileSizeBytes,
          )}
        />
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
                unoptimized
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
