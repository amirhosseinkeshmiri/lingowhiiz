import type { Metadata } from "next";

import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { StartAttempt } from "@/features/placement/presentation/start-attempt";

export const metadata: Metadata = {
  title: "شروع آزمون",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function StartPage({
  params,
}: {
  params: Promise<{ testSlug: string }>;
}) {
  const { testSlug } = await params;
  await requireAuthenticatedUser(
    `/placement-test/start/${encodeURIComponent(testSlug)}`,
  );
  return (
    <div className="placement-run ui-container">
      <StartAttempt slug={testSlug} />
    </div>
  );
}
