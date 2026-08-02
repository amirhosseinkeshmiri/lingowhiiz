import "server-only";

import { z } from "zod";

const environmentSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    APP_URL: z.string().url().optional(),
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).optional(),
    APP_VERSION: z.string().trim().min(1).max(100).optional(),
    DATABASE_URL: z.string().url().startsWith("postgresql://").optional(),
    DIRECT_URL: z
      .union([z.literal(""), z.string().url().startsWith("postgresql://")])
      .optional(),
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV === "production" && value.APP_URL === undefined) {
      context.addIssue({
        code: "custom",
        path: ["APP_URL"],
        message: "APP_URL is required in production.",
      });
    }
    if (value.NODE_ENV === "production" && value.DATABASE_URL === undefined) {
      context.addIssue({
        code: "custom",
        path: ["DATABASE_URL"],
        message: "DATABASE_URL is required in production.",
      });
    }
  });

export type AppEnvironment = {
  nodeEnv: "development" | "test" | "production";
  appUrl: URL;
  logLevel: "debug" | "info" | "warn" | "error";
  appVersion?: string;
  databaseUrl?: string;
  directUrl?: string;
};

export function parseEnvironment(input: NodeJS.ProcessEnv): AppEnvironment {
  const result = environmentSchema.safeParse(input);

  if (!result.success) {
    const fields = result.error.issues.map(
      (issue) => issue.path.join(".") || "environment",
    );
    throw new Error(
      `Invalid environment configuration: ${[...new Set(fields)].join(", ")}`,
    );
  }

  const {
    APP_URL,
    APP_VERSION,
    DATABASE_URL,
    DIRECT_URL,
    LOG_LEVEL,
    NODE_ENV,
  } = result.data;

  return {
    nodeEnv: NODE_ENV,
    appUrl: new URL(APP_URL ?? "http://localhost:3000"),
    logLevel: LOG_LEVEL ?? (NODE_ENV === "production" ? "info" : "debug"),
    ...(APP_VERSION === undefined ? {} : { appVersion: APP_VERSION }),
    ...(DATABASE_URL === undefined ? {} : { databaseUrl: DATABASE_URL }),
    ...(DIRECT_URL === undefined || DIRECT_URL === ""
      ? {}
      : { directUrl: DIRECT_URL }),
  };
}

let cachedEnvironment: AppEnvironment | undefined;

export function getEnvironment(): AppEnvironment {
  cachedEnvironment ??= parseEnvironment(process.env);
  return cachedEnvironment;
}
