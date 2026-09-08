import Link from "next/link";

import { Input, Select } from "@/components/ui";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { saveCourseLanguageAction } from "@/features/catalog/application/language-actions";
import { getCourseLanguageImageUrl } from "@/features/catalog/domain/course-language";
import { getCourseLanguageMediaChoices } from "@/features/catalog/infrastructure/course-language-media";
import { ActionForm } from "@/features/catalog/presentation/action-form";
import { CourseLanguageImage } from "@/features/catalog/presentation/course-language-image";
import { CourseLanguageImagePicker } from "@/features/catalog/presentation/course-language-image-picker";
import { getPrisma } from "@/server/database/prisma";

export default async function CourseLanguagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireAdminRoutePermission("courses.edit");
  const params = await searchParams;
  const mediaQ =
    typeof params.mediaQ === "string" ? params.mediaQ.slice(0, 120) : "";
  const mediaPage = Math.max(
    1,
    Number(typeof params.mediaPage === "string" ? params.mediaPage : 1) || 1,
  );
  const canViewMedia = context.permissions.has("media.view");
  const [languages, media] = await Promise.all([
    getPrisma().courseLanguage.findMany({
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      include: {
        imageMediaAsset: { select: { publicUrl: true, status: true } },
        _count: { select: { courses: true } },
      },
    }),
    canViewMedia
      ? getCourseLanguageMediaChoices(mediaQ, mediaPage)
      : Promise.resolve({ items: [], page: 1, pageCount: 1 }),
  ]);
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ساختار کاتالوگ</p>
          <h1>زبان‌های دوره</h1>
          <p>
            برای هر زبان یک پرچم آماده یا تصویر آماده از کتابخانه رسانه انتخاب
            کنید.
          </p>
        </div>
      </header>
      {canViewMedia ? (
        <div className="language-media-search">
          <form>
            <Input
              defaultValue={mediaQ}
              label="جست‌وجوی رسانه‌های آپلودشده"
              name="mediaQ"
            />
            <button className="ui-button ui-button--secondary ui-button--small">
              جست‌وجو
            </button>
          </form>
          <Link href="/admin/media">بارگذاری فایل جدید در رسانه‌ها</Link>
          <p>
            صفحه {media.page} از {media.pageCount} ·{" "}
            <Link
              href={`?mediaQ=${encodeURIComponent(mediaQ)}&mediaPage=${Math.max(1, media.page - 1)}`}
            >
              قبلی
            </Link>{" "}
            ·{" "}
            <Link
              href={`?mediaQ=${encodeURIComponent(mediaQ)}&mediaPage=${Math.min(media.pageCount, media.page + 1)}`}
            >
              بعدی
            </Link>
          </p>
        </div>
      ) : (
        <p className="admin-notice">
          برای انتخاب تصویر آپلودشده، دسترسی مشاهده رسانه لازم است.
        </p>
      )}
      <div className="catalog-category-grid">
        <LanguageForm
          canPublish={context.permissions.has("courses.publish")}
          media={media.items}
        />
        {languages.map((language) => (
          <LanguageForm
            key={language.id}
            canPublish={context.permissions.has("courses.publish")}
            media={media.items}
            language={{
              ...language,
              imageUrl: getCourseLanguageImageUrl(language),
              courseCount: language._count.courses,
            }}
          />
        ))}
      </div>
    </section>
  );
}

type MediaChoice = {
  id: string;
  publicUrl: string;
  fileName: string;
  altText: string | null;
};
function LanguageForm({
  canPublish,
  media,
  language,
}: {
  canPublish: boolean;
  media: MediaChoice[];
  language?: {
    id: string;
    title: string;
    slug: string;
    imagePath: string | null;
    imageMediaAssetId: string | null;
    imageUrl: string | null;
    isActive: boolean;
    sortOrder: number;
    courseCount: number;
  };
}) {
  return (
    <ActionForm
      action={saveCourseLanguageAction}
      className="catalog-category-form"
    >
      {language ? <input type="hidden" name="id" value={language.id} /> : null}
      <div className="catalog-language-heading">
        <div>
          <h2>{language?.title ?? "زبان جدید"}</h2>
          {language ? <p>{language.courseCount} دوره</p> : null}
        </div>
        {language ? (
          <CourseLanguageImage src={language.imageUrl} title={language.title} />
        ) : null}
      </div>
      {language?.imageMediaAssetId && !language.imageUrl ? (
        <p className="language-image-warning">
          فایل تصویر این زبان آماده یا در دسترس نیست؛ یک تصویر جایگزین انتخاب
          کنید.
        </p>
      ) : null}
      <Input
        defaultValue={language?.title ?? ""}
        label="نام زبان"
        name="title"
        required
      />
      <Input
        defaultValue={language?.slug ?? ""}
        dir="ltr"
        label="اسلاگ"
        name="slug"
        pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
        required
      />
      <CourseLanguageImagePicker
        media={media}
        {...(language
          ? {
              initial: {
                source: language.imageMediaAssetId ? "MEDIA" : "SYSTEM",
                path: language.imagePath ?? "",
                mediaId: language.imageMediaAssetId ?? "",
                url: language.imageUrl,
              },
            }
          : {})}
      />
      <Select
        defaultValue={language?.isActive ? "ACTIVE" : "INACTIVE"}
        label="وضعیت"
        name="status"
      >
        <option value="INACTIVE">غیرفعال</option>
        {canPublish || language?.isActive ? (
          <option value="ACTIVE">فعال</option>
        ) : null}
      </Select>
      <Input
        defaultValue={language?.sortOrder ?? 100}
        label="ترتیب نمایش"
        max={10_000}
        min={0}
        name="sortOrder"
        required
        type="number"
      />
      <button className="ui-button ui-button--primary ui-button--small">
        {language ? "ذخیره تغییرات" : "ساخت زبان"}
      </button>
    </ActionForm>
  );
}
