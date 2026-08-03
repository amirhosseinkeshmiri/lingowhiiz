import { z } from "zod";

export const answerInputSchema = z
  .object({
    optionId: z.string().uuid(),
    currentQuestionOrder: z.number().int().min(0).max(1000).optional(),
  })
  .strict();

export const attemptIdSchema = z.string().uuid();

export function parseOptionOrder(value: unknown): string[] {
  return z.array(z.string().uuid()).length(4).parse(value);
}
