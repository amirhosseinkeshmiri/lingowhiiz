import type { NextRequest } from "next/server";

import { submitAttempt } from "@/features/placement/application/attempt-service";
import { attemptIdSchema } from "@/features/placement/domain/attempt-validation";
import { placementApi } from "@/features/placement/infrastructure/api";
import { getPrisma } from "@/server/database/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> },
) {
  const attemptId = attemptIdSchema.parse((await params).attemptId);
  return placementApi(request, "submit", true, ({ userId, requestId }) =>
    submitAttempt({ prisma: getPrisma(), attemptId, userId, requestId }),
  );
}
