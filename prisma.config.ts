import { defineConfig } from "prisma/config";

const toolingDatabaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node --experimental-strip-types prisma/seed.ts",
  },
  ...(toolingDatabaseUrl ? { datasource: { url: toolingDatabaseUrl } } : {}),
});
