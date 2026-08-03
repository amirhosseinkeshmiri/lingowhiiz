import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import {
  assertBootstrapDatabase,
  maskPhone,
  parseBootstrapArguments,
} from "../src/features/authorization/application/bootstrap-policy.ts";
import { bootstrapSuperAdministrator } from "../src/features/authorization/application/bootstrap.ts";

async function main() {
  const options = parseBootstrapArguments(process.argv.slice(2));
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");
  const target = assertBootstrapDatabase(databaseUrl, options);
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  try {
    const result = await bootstrapSuperAdministrator(prisma, {
      phoneNumber: options.phoneNumber,
      environment: options.environment,
    });
    process.stdout.write(
      `${result.alreadyAssigned ? "Already assigned" : "Assigned"} super-administrator role to ${maskPhone(options.phoneNumber)} on ${target.hostname}/${target.databaseName}.\n`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `Bootstrap failed: ${error instanceof Error ? error.message : "unexpected error"}\n`,
  );
  process.exitCode = 1;
});
