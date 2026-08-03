import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPlacementPreview } from "@/features/placement/infrastructure/queries";
import { PlacementPreview } from "@/features/placement/presentation/preview";

export default async function PlacementPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ testId: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const actor = await requireAdminRoutePermission("placement_tests.view");
  const { testId } = await params;
  const review = (await searchParams).mode === "review";
  if (review && !actor.permissions.has("placement_tests.edit"))
    await requireAdminRoutePermission("placement_attempts.review");
  const data = await getPlacementPreview(testId);
  if (!data) notFound();
  return (
    <section className="admin-page">
      <nav className="placement-preview-switch" aria-label="حالت پیش‌نمایش">
        <Link href={`/admin/placement-tests/${testId}/preview`}>
          نمای زبان‌آموز
        </Link>
        <Link href={`/admin/placement-tests/${testId}/preview?mode=review`}>
          بازبینی پاسخ
        </Link>
      </nav>
      <PlacementPreview data={data} review={review} />
    </section>
  );
}
