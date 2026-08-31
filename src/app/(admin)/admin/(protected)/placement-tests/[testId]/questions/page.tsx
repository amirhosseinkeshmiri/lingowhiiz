import { redirect } from "next/navigation";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";

export default async function PlacementQuestionsPage({
  params,
}: {
  params: Promise<{ testId: string }>;
}) {
  await requireAdminRoutePermission("placement_tests.edit");
  const { testId } = await params;
  redirect(`/admin/placement-tests/${testId}/edit`);
}
