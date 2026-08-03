import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { ActionForm } from "@/features/catalog/presentation/action-form";
import {
  duplicatePlacementTestAction,
  placementTestLifecycleAction,
} from "@/features/placement/application/actions";
import {
  getPlacementEditorOptions,
  getPlacementTestEditor,
} from "@/features/placement/infrastructure/queries";
import { PlacementTestEditor } from "@/features/placement/presentation/test-editor";

export default async function EditPlacementTestPage({
  params,
}: {
  params: Promise<{ testId: string }>;
}) {
  const actor = await requireAdminRoutePermission("placement_tests.edit");
  const { testId } = await params;
  const [test, { courses }] = await Promise.all([
    getPlacementTestEditor(testId),
    getPlacementEditorOptions(),
  ]);
  if (!test) notFound();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">{test.status}</p>
          <h1>{test.title}</h1>
          <p>
            {test._count.questions} سؤال · {test.versions.length} نسخه immutable
            · {test._count.attempts} تلاش
          </p>
        </div>
        <div className="placement-header-actions">
          <Link href={`/admin/placement-tests/${test.id}/questions`}>
            مدیریت سؤال‌ها
          </Link>
          <Link href={`/admin/placement-tests/${test.id}/preview`}>
            پیش‌نمایش
          </Link>
        </div>
      </header>
      <PlacementTestEditor test={test} courses={courses} />
      <section className="catalog-editor__section">
        <h2>نسخه‌ها</h2>
        {test.versions.length ? (
          <ol>
            {test.versions.map((version) => (
              <li key={version.id}>
                نسخه {version.versionNumber} · حداکثر {version.maximumScore}{" "}
                امتیاز ·{" "}
                <time>{version.publishedAt.toLocaleString("fa-IR")}</time>
              </li>
            ))}
          </ol>
        ) : (
          <p>هنوز نسخه‌ای منتشر نشده است.</p>
        )}
      </section>
      {actor.permissions.has("placement_tests.publish") ? (
        <ActionForm
          action={placementTestLifecycleAction}
          className="placement-inline-form"
        >
          <input type="hidden" name="testId" value={test.id} />
          <button
            className="ui-button ui-button--secondary ui-button--medium"
            name="intent"
            value="publish"
          >
            انتشار نسخه جدید
          </button>
          {test.status === "PUBLISHED" ? (
            <button
              className="ui-button ui-button--outline ui-button--medium"
              name="intent"
              value="unpublish"
            >
              غیرفعال‌سازی
            </button>
          ) : null}
          <button
            className="ui-button ui-button--outline ui-button--medium"
            name="intent"
            value="archive"
          >
            آرشیو
          </button>
        </ActionForm>
      ) : null}
      {actor.permissions.has("placement_tests.create") ? (
        <ActionForm
          action={duplicatePlacementTestAction}
          className="placement-inline-form"
        >
          <input type="hidden" name="testId" value={test.id} />
          <button className="ui-button ui-button--outline ui-button--medium">
            ساخت کپی پیش‌نویس
          </button>
        </ActionForm>
      ) : null}
    </section>
  );
}
