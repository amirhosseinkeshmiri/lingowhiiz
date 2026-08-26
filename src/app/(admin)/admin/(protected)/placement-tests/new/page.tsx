import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPlacementEditorOptions } from "@/features/placement/infrastructure/queries";
import { PlacementTestEditor } from "@/features/placement/presentation/test-editor";

export default async function NewPlacementTestPage() {
  const actor = await requireAdminRoutePermission("placement_tests.create");
  const { courses } = await getPlacementEditorOptions();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">پیش‌نویس جدید</p>
          <h1>ساخت آزمون تعیین سطح</h1>
        </div>
      </header>
      <PlacementTestEditor
        test={null}
        courses={courses}
        canPublish={actor.permissions.has("placement_tests.publish")}
      />
    </section>
  );
}
