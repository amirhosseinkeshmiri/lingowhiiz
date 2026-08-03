import type { NextRequest } from "next/server";

import { getLearnerAttempt } from "@/features/placement/application/attempt-service";
import { attemptIdSchema } from "@/features/placement/domain/attempt-validation";
import { placementApi } from "@/features/placement/infrastructure/api";
import { getPrisma } from "@/server/database/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> },
) {
  const attemptId = attemptIdSchema.parse((await params).attemptId);
  return placementApi(request, "read", false, ({ userId, requestId }) =>
    getLearnerAttempt({ prisma: getPrisma(), attemptId, userId, requestId }),
  );
}
