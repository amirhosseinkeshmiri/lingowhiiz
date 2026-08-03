import { Input, Select, Textarea } from "@/components/ui";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { saveCategoryAction } from "@/features/catalog/application/category-actions";
import { ActionForm } from "@/features/catalog/presentation/action-form";
import { getPrisma } from "@/server/database/prisma";
export default async function CategoriesPage() {
  const context = await requireAdminRoutePermission("courses.edit");
  const canPublish = context.permissions.has("courses.publish");
  const categories = await getPrisma().courseCategory.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { courses: true } } },
  });
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ساختار کاتالوگ</p>
          <h1>دسته‌بندی دوره‌ها</h1>
          <p>کلیدهای seed پایدارند؛ عنوان و توضیح‌ها در اختیار مالک هستند.</p>
        </div>
      </header>
      <div className="catalog-category-grid">
        <ActionForm
          action={saveCategoryAction}
          className="catalog-category-form"
        >
          <h2>دسته جدید</h2>
          <Input label="کلید پایدار" name="key" required dir="ltr" />
          <Input label="عنوان فارسی" name="title" required />
          <Input label="نامک" name="slug" required dir="ltr" />
          <Textarea label="توضیح کوتاه" name="shortDescription" />
          <Textarea label="توضیح کامل" name="description" />
          <Input
            label="ترتیب"
            name="sortOrder"
            type="number"
            min={0}
            defaultValue={100}
          />
          <Select label="وضعیت" name="status" defaultValue="DRAFT">
            <option value="DRAFT">پیش‌نویس</option>
            {canPublish ? <option value="PUBLISHED">منتشرشده</option> : null}
            {canPublish ? <option value="ARCHIVED">آرشیو</option> : null}
          </Select>
          <button className="ui-button ui-button--primary ui-button--small">
            ساخت دسته
          </button>
        </ActionForm>
        {categories.map((item) => (
          <ActionForm
            key={item.id}
            action={saveCategoryAction}
            className="catalog-category-form"
          >
            <input type="hidden" name="id" value={item.id} />
            <h2>{item.title}</h2>
            <p>{item._count.courses} دوره</p>
            <Input
              label="کلید پایدار"
              name="key"
              required
              dir="ltr"
              defaultValue={item.key}
            />
            <Input
              label="عنوان فارسی"
              name="title"
              required
              defaultValue={item.title}
            />
            <Input
              label="نامک"
              name="slug"
              required
              dir="ltr"
              defaultValue={item.slug}
            />
            <Textarea
              label="توضیح کوتاه"
              name="shortDescription"
              defaultValue={item.shortDescription ?? ""}
            />
            <Textarea
              label="توضیح کامل"
              name="description"
              defaultValue={item.description ?? ""}
            />
            <Input
              label="ترتیب"
              name="sortOrder"
              type="number"
              min={0}
              defaultValue={item.sortOrder}
            />
            <Select label="وضعیت" name="status" defaultValue={item.status}>
              <option value="DRAFT">پیش‌نویس</option>
              {canPublish || item.status === "PUBLISHED" ? (
                <option value="PUBLISHED">منتشرشده</option>
              ) : null}
              {canPublish || item.status === "ARCHIVED" ? (
                <option value="ARCHIVED">آرشیو</option>
              ) : null}
            </Select>
            <button className="ui-button ui-button--primary ui-button--small">
              ذخیره تغییرات
            </button>
          </ActionForm>
        ))}
      </div>
    </section>
  );
}
