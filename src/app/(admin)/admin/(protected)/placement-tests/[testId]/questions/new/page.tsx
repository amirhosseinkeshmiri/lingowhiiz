import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPlacementEditorOptions } from "@/features/placement/infrastructure/queries";
import { PlacementQuestionEditor } from "@/features/placement/presentation/question-editor";

export default async function NewQuestionPage({
  params,
}: {
  params: Promise<{ testId: string }>;
}) {
  await requireAdminRoutePermission("placement_tests.edit");
  const { testId } = await params;
  const { skills, media } = await getPlacementEditorOptions();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">چهارگزینه‌ای</p>
          <h1>سؤال جدید</h1>
        </div>
      </header>
      <PlacementQuestionEditor
        testId={testId}
        question={null}
        skills={skills}
        media={media}
      />
    </section>
  );
}
