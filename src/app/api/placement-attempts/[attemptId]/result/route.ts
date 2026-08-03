import type { NextRequest } from "next/server";

import { attemptIdSchema } from "@/features/placement/domain/attempt-validation";
import { placementApi } from "@/features/placement/infrastructure/api";
import { getLearnerResult } from "@/features/placement/infrastructure/learner-queries";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> },
) {
  const attemptId = attemptIdSchema.parse((await params).attemptId);
  return placementApi(request, "read", false, ({ userId }) =>
    getLearnerResult(attemptId, userId),
  );
}
