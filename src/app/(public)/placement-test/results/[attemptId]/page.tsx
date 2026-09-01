import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { getLearnerResult } from "@/features/placement/infrastructure/learner-queries";
import { PlacementResultCard } from "@/features/placement/presentation/result-card";

export const metadata: Metadata = {
  title: "نتیجه تعیین سطح",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function ResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const user = await requireAuthenticatedUser(
    `/placement-test/results/${attemptId}`,
  );
  const result = await getLearnerResult(attemptId, user.id).catch(() => null);
  if (!result) notFound();
  return (
    <div className="placement-shell">
      <PlacementResultCard result={result} />
    </div>
  );
}
