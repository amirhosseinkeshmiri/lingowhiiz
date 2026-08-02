import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

import { getEnvironment } from "../../config/env";

const globalDatabase = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  const databaseUrl = getEnvironment().databaseUrl;
  if (!databaseUrl) throw new Error("Database configuration is unavailable.");
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
}

export function getPrisma(): PrismaClient {
  const client = globalDatabase.prisma ?? createPrismaClient();
  if (getEnvironment().nodeEnv !== "production") globalDatabase.prisma = client;
  return client;
}

export type DatabaseClient = PrismaClient;
