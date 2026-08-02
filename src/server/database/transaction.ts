import "server-only";

import type { Prisma } from "@prisma/client";

import { normalizeDatabaseError } from "./errors";
import { getPrisma } from "./prisma";

export async function withDatabaseTransaction<T>(
  operation: (transaction: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  try {
    return await getPrisma().$transaction(operation, {
      maxWait: 2_000,
      timeout: 5_000,
    });
  } catch (error) {
    throw normalizeDatabaseError(error);
  }
}
