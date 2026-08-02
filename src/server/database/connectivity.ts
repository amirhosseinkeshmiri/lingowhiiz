import "server-only";

import { getPrisma } from "./prisma";

export async function checkDatabaseConnection(): Promise<void> {
  await getPrisma().$queryRaw`SELECT 1`;
}
