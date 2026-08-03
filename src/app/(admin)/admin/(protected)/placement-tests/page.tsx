import Link from "next/link";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { parseSearchParams } from "@/features/catalog/domain/filters";
import { Pagination } from "@/features/catalog/presentation/pagination";
import { placementTestFilterSchema } from "@/features/placement/domain/validation";
import { getPlacementTests } from "@/features/placement/infrastructure/queries";

export default async function PlacementTestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminRoutePermission("placement_tests.view");
  const raw = parseSearchParams(await searchParams);
  const filters = placementTestFilterSchema.parse(raw);
  const result = await getPlacementTests(filters);
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">تعیین سطح</p>
          <h1>آزمون‌ها</h1>
          <p>تعریف قابل ویرایش و نسخه‌های منتشرشدهٔ تغییرناپذیر.</p>
        </div>
        {actor.permissions.has("placement_tests.create") ? (
          <Link
            className="ui-button ui-button--secondary ui-button--medium"
            href="/admin/placement-tests/new"
          >
            آزمون جدید
          </Link>
        ) : null}
      </header>
      <form className="catalog-filters">
        <label>
          جست‌وجو
          <input className="ui-input" name="q" defaultValue={filters.q} />
        </label>
        <label>
          وضعیت
          <select
            className="ui-select"
            name="status"
            defaultValue={filters.status}
          >
            <option value="">همه</option>
            <option value="DRAFT">پیش‌نویس</option>
            <option value="PUBLISHED">منتشرشده</option>
            <option value="INACTIVE">غیرفعال</option>
            <option value="ARCHIVED">آرشیو</option>
          </select>
        </label>
        <label>
          زبان
          <input
            className="ui-input"
            name="language"
            dir="ltr"
            defaultValue={filters.language}
          />
        </label>
        <label>
          مرتب‌سازی
          <select className="ui-select" name="sort" defaultValue={filters.sort}>
            <option value="newest">جدیدترین</option>
            <option value="oldest">قدیمی‌ترین</option>
            <option value="title">عنوان</option>
          </select>
        </label>
        <button className="ui-button ui-button--primary ui-button--small">
          اعمال
        </button>
      </form>
      {result.items.length ? (
        <div className="catalog-admin-list">
          {result.items.map((test) => (
            <article key={test.id}>
              <div>
                <span
                  className={`catalog-status is-${test.status.toLowerCase()}`}
                >
                  {test.status}
                </span>
                <h2>{test.title}</h2>
                <p>
                  {test.language} · نسخه فعال:{" "}
                  {test.publishedVersion?.versionNumber ?? "ندارد"}
                </p>
                <small>
                  {test._count.questions} سؤال · {test._count.versions} نسخه ·{" "}
                  {test._count.attempts} تلاش
                </small>
              </div>
              {actor.permissions.has("placement_tests.edit") ? (
                <Link href={`/admin/placement-tests/${test.id}/edit`}>
                  مدیریت آزمون
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h2>آزمونی وجود ندارد</h2>
          <p>هیچ محتوای آزمون ساختگی در seed ایجاد نمی‌شود.</p>
        </div>
      )}
      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        params={new URLSearchParams(raw as Record<string, string>)}
      />
    </section>
  );
}
