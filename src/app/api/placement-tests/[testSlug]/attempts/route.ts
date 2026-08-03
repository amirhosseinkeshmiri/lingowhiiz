import type { NextRequest } from "next/server";

import { startOrResumeAttempt } from "@/features/placement/application/attempt-service";
import { placementApi } from "@/features/placement/infrastructure/api";
import { getPrisma } from "@/server/database/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ testSlug: string }> },
) {
  const { testSlug } = await params;
  return placementApi(request, "start", true, ({ userId, requestId }) =>
    startOrResumeAttempt({
      prisma: getPrisma(),
      userId,
      requestId,
      testSlug,
    }),
  );
}
