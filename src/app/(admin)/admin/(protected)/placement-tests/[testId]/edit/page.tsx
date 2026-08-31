import { notFound } from "next/navigation";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { ActionForm } from "@/features/catalog/presentation/action-form";
import { placementTestLifecycleAction } from "@/features/placement/application/actions";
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
            {test._count.questions} سؤال · {test._count.attempts} تلاش ثبت‌شده
          </p>
        </div>
      </header>
      <PlacementTestEditor
        test={test}
        courses={courses}
        canPublish={actor.permissions.has("placement_tests.publish")}
      />
      {actor.permissions.has("placement_tests.publish") ? (
        <ActionForm
          action={placementTestLifecycleAction}
          className="placement-inline-form"
        >
          <input type="hidden" name="testId" value={test.id} />
          {test.status === "PUBLISHED" ? (
            <button
              className="ui-button ui-button--outline ui-button--medium"
              name="intent"
              value="unpublish"
            >
              غیرفعال‌سازی
            </button>
          ) : null}
          {test.status === "ARCHIVED" ? (
            <button
              className="ui-button ui-button--outline ui-button--medium"
              name="intent"
              value="restore"
            >
              بازگردانی به پیش‌نویس
            </button>
          ) : (
            <button
              className="ui-button ui-button--outline ui-button--medium"
              name="intent"
              value="archive"
            >
              آرشیو
            </button>
          )}
        </ActionForm>
      ) : null}
    </section>
  );
}
