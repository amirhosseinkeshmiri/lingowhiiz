import { notFound } from "next/navigation";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  getPlacementEditorOptions,
  getPlacementQuestion,
} from "@/features/placement/infrastructure/queries";
import { PlacementQuestionEditor } from "@/features/placement/presentation/question-editor";

export default async function EditQuestionPage({
  params,
}: {
  params: Promise<{ testId: string; questionId: string }>;
}) {
  await requireAdminRoutePermission("placement_tests.edit");
  const { testId, questionId } = await params;
  const [question, { skills, media }] = await Promise.all([
    getPlacementQuestion(testId, questionId),
    getPlacementEditorOptions(),
  ]);
  if (!question) notFound();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ویرایش سؤال</p>
          <h1>{question.prompt}</h1>
        </div>
      </header>
      <PlacementQuestionEditor
        testId={testId}
        question={question}
        skills={skills}
        media={media}
      />
    </section>
  );
}
