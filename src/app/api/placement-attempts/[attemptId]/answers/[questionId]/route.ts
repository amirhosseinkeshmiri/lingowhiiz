import type { NextRequest } from "next/server";

import { saveAttemptAnswer } from "@/features/placement/application/attempt-service";
import {
  answerInputSchema,
  attemptIdSchema,
} from "@/features/placement/domain/attempt-validation";
import { placementApi } from "@/features/placement/infrastructure/api";
import { getPrisma } from "@/server/database/prisma";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ attemptId: string; questionId: string }> },
) {
  const route = await params;
  const attemptId = attemptIdSchema.parse(route.attemptId);
  const questionId = attemptIdSchema.parse(route.questionId);
  return placementApi(
    request,
    "answer",
    true,
    async ({ userId, requestId }) => {
      const body = answerInputSchema.parse(await request.json());
      return saveAttemptAnswer({
        prisma: getPrisma(),
        attemptId,
        questionId,
        userId,
        requestId,
        optionId: body.optionId,
        ...(body.currentQuestionOrder === undefined
          ? {}
          : { currentQuestionOrder: body.currentQuestionOrder }),
      });
    },
  );
}
