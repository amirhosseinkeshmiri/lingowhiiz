import Image from "next/image";

import { Input, Select } from "@/components/ui";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { saveCourseLanguageAction } from "@/features/catalog/application/language-actions";
import { courseLanguageImages } from "@/features/catalog/domain/course-language";
import { ActionForm } from "@/features/catalog/presentation/action-form";
import { getPrisma } from "@/server/database/prisma";

export default async function CourseLanguagesPage() {
  const context = await requireAdminRoutePermission("courses.edit");
  const canPublish = context.permissions.has("courses.publish");
  const languages = await getPrisma().courseLanguage.findMany({
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    include: { _count: { select: { courses: true } } },
  });

  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ساختار کاتالوگ</p>
          <h1>زبان‌های دوره</h1>
          <p>زبان مسیر اصلی کشف دوره است و از دسته‌بندی دوره جدا می‌ماند.</p>
        </div>
      </header>
      <div className="catalog-category-grid">
        <LanguageForm canPublish={canPublish} />
        {languages.map((language) => (
          <LanguageForm
            canPublish={canPublish}
            key={language.id}
            language={{ ...language, courseCount: language._count.courses }}
          />
        ))}
      </div>
    </section>
  );
}

function LanguageForm({
  canPublish,
  language,
}: {
  canPublish: boolean;
  language?: {
    id: string;
    title: string;
    slug: string;
    imagePath: string;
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
          <Image
            alt={`پرچم زبان ${language.title}`}
            src={language.imagePath}
            width={56}
            height={56}
          />
        ) : null}
      </div>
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
      <Select
        defaultValue={language?.imagePath ?? ""}
        label="تصویر زبان"
        name="imagePath"
        required
      >
        <option value="">انتخاب تصویر</option>
        {courseLanguageImages.map((image) => (
          <option key={image.path} value={image.path}>
            {image.label} · {image.path}
          </option>
        ))}
      </Select>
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
