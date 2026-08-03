import type { Metadata } from "next";

import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { getLearnerAttempt } from "@/features/placement/application/attempt-service";
import { AttemptRunner } from "@/features/placement/presentation/attempt-runner";
import { getPrisma } from "@/server/database/prisma";
import { resolveRequestId } from "@/server/security/request-id";

export const metadata: Metadata = {
  title: "آزمون تعیین سطح",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function AttemptPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const user = await requireAuthenticatedUser(
    `/placement-test/attempts/${attemptId}`,
  );
  const attempt = await getLearnerAttempt({
    prisma: getPrisma(),
    attemptId,
    userId: user.id,
    requestId: resolveRequestId(null),
  });
  const initialData = JSON.parse(JSON.stringify(attempt));
  return (
    <div className="placement-run ui-container">
      <AttemptRunner attemptId={attemptId} initialData={initialData} />
    </div>
  );
}
