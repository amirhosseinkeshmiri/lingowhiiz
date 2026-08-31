import "server-only";

import { z } from "zod";

import {
  DEFAULT_MEDIA_MAX_FILE_SIZE_BYTES,
  MAX_MEDIA_MAX_FILE_SIZE_BYTES,
  MIN_MEDIA_MAX_FILE_SIZE_BYTES,
} from "./media-upload";

const nodeEnvironmentSchema = z
  .enum(["development", "test", "production"])
  .default("development");
const appUrlSchema = z
  .string()
  .url()
  .superRefine((value, context) => {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      return;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:")
      context.addIssue({ code: "custom", message: "Unsupported protocol." });
    if (url.username || url.password)
      context.addIssue({
        code: "custom",
        message: "Credentials are forbidden.",
      });
    if (url.pathname !== "/" || url.search || url.hash)
      context.addIssue({
        code: "custom",
        message: "APP_URL must be an origin.",
      });
  })
  .optional();
const cookieNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/)
  .default("lingowhiiz_session");
const otpSecretSchema = z
  .string()
  .min(32)
  .max(512)
  .refine((value) => value.trim().length >= 32, "Secret is too weak.")
  .optional();

function validateProductionAppUrl(
  value: { NODE_ENV: string; APP_URL?: string | undefined },
  context: z.RefinementCtx,
) {
  if (value.NODE_ENV !== "production" || value.APP_URL === undefined) return;
  let url: URL;
  try {
    url = new URL(value.APP_URL);
  } catch {
    return;
  }
  const loopback = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  if (url.protocol !== "https:" && !loopback)
    context.addIssue({
      code: "custom",
      path: ["APP_URL"],
      message: "Production APP_URL must use HTTPS.",
    });
}

const publicEnvironmentSchema = z
  .object({
    NODE_ENV: nodeEnvironmentSchema,
    APP_URL: appUrlSchema,
    PUBLIC_BRANCHES_ENABLED: z.enum(["true", "false"]).default("false"),
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV === "production" && value.APP_URL === undefined) {
      context.addIssue({
        code: "custom",
        path: ["APP_URL"],
        message: "APP_URL is required in production.",
      });
    }
    validateProductionAppUrl(value, context);
  });

const operationalEnvironmentSchema = z.object({
  NODE_ENV: nodeEnvironmentSchema,
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).optional(),
  APP_VERSION: z.string().trim().min(1).max(100).optional(),
});

const sessionCookieEnvironmentSchema = z.object({
  NODE_ENV: nodeEnvironmentSchema,
  AUTH_COOKIE_NAME: cookieNameSchema,
});

const environmentSchema = z
  .object({
    NODE_ENV: nodeEnvironmentSchema,
    APP_URL: appUrlSchema,
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).optional(),
    APP_VERSION: z.string().trim().min(1).max(100).optional(),
    PUBLIC_BRANCHES_ENABLED: z.enum(["true", "false"]).default("false"),
    DATABASE_URL: z.string().url().startsWith("postgresql://").optional(),
    DIRECT_URL: z
      .union([z.literal(""), z.string().url().startsWith("postgresql://")])
      .optional(),
    AUTH_COOKIE_NAME: cookieNameSchema,
    SESSION_TTL_SECONDS: z.coerce
      .number()
      .int()
      .min(900)
      .max(2_592_000)
      .default(604_800),
    OTP_HASH_SECRET: otpSecretSchema,
    OTP_LENGTH: z.coerce.number().int().min(6).max(8).default(6),
    OTP_EXPIRATION_SECONDS: z.coerce
      .number()
      .int()
      .min(60)
      .max(600)
      .default(300),
    OTP_RESEND_COOLDOWN_SECONDS: z.coerce
      .number()
      .int()
      .min(30)
      .max(300)
      .default(60),
    OTP_MAX_ATTEMPTS: z.coerce.number().int().min(3).max(10).default(5),
    SMS_PROVIDER: z.enum(["development", "production"]).default("development"),
    SMS_OTP_ENDPOINT: z.string().trim().min(1).optional(),
    SMS_API_KEY: z.string().min(1).optional(),
    SMS_TEMPLATE_ID: z.string().min(1).optional(),
    SMS_SENDER: z.string().min(1).optional(),
    SMS_TIMEOUT_MS: z.coerce.number().int().min(500).max(15_000).default(5_000),
    SMS_DEVELOPMENT_EXPOSE_OTP: z.enum(["true", "false"]).default("false"),
    RATE_LIMIT_PROVIDER: z.enum(["memory", "shared"]).default("memory"),
    RATE_LIMIT_URL: z.string().url().optional(),
    RATE_LIMIT_TOKEN: z.string().min(1).optional(),
    TRUST_PROXY: z.enum(["false", "loopback"]).default("false"),
    MEDIA_STORAGE_PROVIDER: z
      .enum(["filesystem", "local", "s3", "disabled"])
      .default("filesystem"),
    MEDIA_STORAGE_ROOT: z
      .string()
      .trim()
      .min(1)
      .max(500)
      .refine(
        (value) =>
          !value.includes("\\") &&
          !value.split("/").includes("..") &&
          !/[\u0000-\u001f\u007f]/.test(value),
        "Media storage root is unsafe.",
      )
      .optional(),
    MEDIA_PUBLIC_BASE_PATH: z.literal("/media").default("/media"),
    MEDIA_LOCAL_DIRECTORY: z
      .string()
      .trim()
      .min(1)
      .max(300)
      .refine(
        (value) =>
          !/^(?:[A-Za-z]:[\\/]|[\\/])/.test(value) &&
          !value.includes("\\") &&
          !value.split("/").includes("..") &&
          !/[\u0000-\u001f\u007f]/.test(value),
        "Local media directory must remain relative.",
      )
      .default(".media-development"),
    MEDIA_MAX_FILE_SIZE_BYTES: z.coerce
      .number()
      .int()
      .min(MIN_MEDIA_MAX_FILE_SIZE_BYTES)
      .max(MAX_MEDIA_MAX_FILE_SIZE_BYTES)
      .default(DEFAULT_MEDIA_MAX_FILE_SIZE_BYTES),
    MEDIA_S3_ENDPOINT: z.string().url().optional(),
    MEDIA_S3_REGION: z.string().trim().min(1).max(100).optional(),
    MEDIA_S3_BUCKET: z
      .string()
      .trim()
      .min(3)
      .max(63)
      .regex(/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/)
      .optional(),
    MEDIA_S3_ACCESS_KEY_ID: z.string().trim().min(1).max(512).optional(),
    MEDIA_S3_SECRET_ACCESS_KEY: z.string().min(1).max(512).optional(),
    MEDIA_PUBLIC_BASE_URL: z.string().url().optional(),
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV === "production" && value.APP_URL === undefined) {
      context.addIssue({
        code: "custom",
        path: ["APP_URL"],
        message: "APP_URL is required in production.",
      });
    }
    validateProductionAppUrl(value, context);
    if (value.NODE_ENV === "production" && value.DATABASE_URL === undefined) {
      context.addIssue({
        code: "custom",
        path: ["DATABASE_URL"],
        message: "DATABASE_URL is required in production.",
      });
    }
    if (value.NODE_ENV !== "test" && value.OTP_HASH_SECRET === undefined) {
      context.addIssue({
        code: "custom",
        path: ["OTP_HASH_SECRET"],
        message: "OTP_HASH_SECRET is required at runtime.",
      });
    }
    if (
      value.NODE_ENV === "production" &&
      value.SMS_PROVIDER === "development"
    ) {
      context.addIssue({
        code: "custom",
        path: ["SMS_PROVIDER"],
        message: "A production SMS provider is required in production.",
      });
    }
    if (
      value.NODE_ENV === "production" &&
      value.SMS_DEVELOPMENT_EXPOSE_OTP === "true"
    ) {
      context.addIssue({
        code: "custom",
        path: ["SMS_DEVELOPMENT_EXPOSE_OTP"],
        message: "Development OTP exposure is unavailable in production.",
      });
    }
    if (value.RATE_LIMIT_PROVIDER === "shared") {
      context.addIssue({
        code: "custom",
        path: ["RATE_LIMIT_PROVIDER"],
        message: "Shared rate limiting is not implemented.",
      });
    }
    if (
      value.NODE_ENV === "production" &&
      value.MEDIA_STORAGE_PROVIDER === "local"
    ) {
      context.addIssue({
        code: "custom",
        path: ["MEDIA_STORAGE_PROVIDER"],
        message: "Local media storage is unavailable in production.",
      });
    }
    if (
      value.NODE_ENV === "production" &&
      value.MEDIA_STORAGE_PROVIDER === "filesystem" &&
      value.MEDIA_STORAGE_ROOT &&
      !value.MEDIA_STORAGE_ROOT.startsWith("/data/")
    )
      context.addIssue({
        code: "custom",
        path: ["MEDIA_STORAGE_ROOT"],
        message:
          "Production filesystem media storage must use a mounted /data path.",
      });
    if (value.MEDIA_STORAGE_PROVIDER === "s3") {
      for (const field of [
        "MEDIA_S3_ENDPOINT",
        "MEDIA_S3_REGION",
        "MEDIA_S3_BUCKET",
        "MEDIA_S3_ACCESS_KEY_ID",
        "MEDIA_S3_SECRET_ACCESS_KEY",
        "MEDIA_PUBLIC_BASE_URL",
      ] as const) {
        if (!value[field])
          context.addIssue({
            code: "custom",
            path: [field],
            message: `${field} is required for S3 media storage.`,
          });
      }
      if (value.NODE_ENV === "production") {
        for (const field of [
          "MEDIA_S3_ENDPOINT",
          "MEDIA_PUBLIC_BASE_URL",
        ] as const) {
          if (value[field] && new URL(value[field]).protocol !== "https:")
            context.addIssue({
              code: "custom",
              path: [field],
              message: `${field} must use HTTPS in production.`,
            });
        }
      }
    }
  });

export type AppEnvironment = {
  nodeEnv: "development" | "test" | "production";
  appUrl: URL;
  logLevel: "debug" | "info" | "warn" | "error";
  appVersion?: string;
  databaseUrl?: string;
  directUrl?: string;
  auth: {
    cookieName: string;
    sessionTtlSeconds: number;
    otpHashSecret: string;
    otpLength: number;
    otpExpirationSeconds: number;
    otpResendCooldownSeconds: number;
    otpMaxAttempts: number;
  };
  sms: {
    provider: "development" | "production";
    otpEndpoint?: string;
    apiKey?: string;
    templateId?: string;
    sender?: string;
    timeoutMs: number;
    exposeDevelopmentOtp: boolean;
  };
  rateLimit: { provider: "memory" | "shared"; url?: string; token?: string };
  trustProxy: "false" | "loopback";
  media: {
    provider: "filesystem" | "local" | "s3" | "disabled";
    storageRoot?: string;
    publicBasePath: "/media";
    maxFileSizeBytes: number;
    s3?: {
      endpoint: URL;
      region: string;
      bucket: string;
      accessKeyId: string;
      secretAccessKey: string;
      publicBaseUrl: URL;
    };
  };
};

export type PublicEnvironment = {
  nodeEnv: "development" | "test" | "production";
  appUrl: URL;
  publicBranchesEnabled: boolean;
};

export type OperationalEnvironment = {
  nodeEnv: "development" | "test" | "production";
  logLevel: "debug" | "info" | "warn" | "error";
  appVersion?: string;
};

export type SessionCookieEnvironment = {
  nodeEnv: "development" | "test" | "production";
  auth: { cookieName: string };
};

function invalidEnvironmentError(error: z.ZodError) {
  const fields = error.issues.map(
    (issue) => issue.path.join(".") || "environment",
  );
  return new Error(
    `Invalid environment configuration: ${[...new Set(fields)].join(", ")}`,
  );
}

export function parsePublicEnvironment(
  input: NodeJS.ProcessEnv,
): PublicEnvironment {
  const result = publicEnvironmentSchema.safeParse(input);
  if (!result.success) throw invalidEnvironmentError(result.error);
  return {
    nodeEnv: result.data.NODE_ENV,
    appUrl: new URL(result.data.APP_URL ?? "http://localhost:3000"),
    publicBranchesEnabled: result.data.PUBLIC_BRANCHES_ENABLED === "true",
  };
}

export function parseOperationalEnvironment(
  input: NodeJS.ProcessEnv,
): OperationalEnvironment {
  const result = operationalEnvironmentSchema.safeParse(input);
  if (!result.success) throw invalidEnvironmentError(result.error);
  return {
    nodeEnv: result.data.NODE_ENV,
    logLevel:
      result.data.LOG_LEVEL ??
      (result.data.NODE_ENV === "production" ? "info" : "debug"),
    ...(result.data.APP_VERSION === undefined
      ? {}
      : { appVersion: result.data.APP_VERSION }),
  };
}

export function parseSessionCookieEnvironment(
  input: NodeJS.ProcessEnv,
): SessionCookieEnvironment {
  const result = sessionCookieEnvironmentSchema.safeParse(input);
  if (!result.success) throw invalidEnvironmentError(result.error);
  return {
    nodeEnv: result.data.NODE_ENV,
    auth: { cookieName: result.data.AUTH_COOKIE_NAME },
  };
}

export function parseEnvironment(input: NodeJS.ProcessEnv): AppEnvironment {
  const result = environmentSchema.safeParse(input);

  if (!result.success) throw invalidEnvironmentError(result.error);

  const {
    APP_URL,
    APP_VERSION,
    DATABASE_URL,
    DIRECT_URL,
    LOG_LEVEL,
    AUTH_COOKIE_NAME,
    SESSION_TTL_SECONDS,
    OTP_HASH_SECRET,
    OTP_LENGTH,
    OTP_EXPIRATION_SECONDS,
    OTP_RESEND_COOLDOWN_SECONDS,
    OTP_MAX_ATTEMPTS,
    SMS_PROVIDER,
    SMS_OTP_ENDPOINT,
    SMS_API_KEY,
    SMS_TEMPLATE_ID,
    SMS_SENDER,
    SMS_TIMEOUT_MS,
    SMS_DEVELOPMENT_EXPOSE_OTP,
    RATE_LIMIT_PROVIDER,
    RATE_LIMIT_URL,
    RATE_LIMIT_TOKEN,
    TRUST_PROXY,
    MEDIA_STORAGE_PROVIDER,
    MEDIA_STORAGE_ROOT,
    MEDIA_PUBLIC_BASE_PATH,
    MEDIA_LOCAL_DIRECTORY,
    MEDIA_MAX_FILE_SIZE_BYTES,
    MEDIA_S3_ENDPOINT,
    MEDIA_S3_REGION,
    MEDIA_S3_BUCKET,
    MEDIA_S3_ACCESS_KEY_ID,
    MEDIA_S3_SECRET_ACCESS_KEY,
    MEDIA_PUBLIC_BASE_URL,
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
    auth: {
      cookieName: AUTH_COOKIE_NAME,
      sessionTtlSeconds: SESSION_TTL_SECONDS,
      otpHashSecret:
        OTP_HASH_SECRET ?? "test-only-otp-secret-at-least-32-characters",
      otpLength: OTP_LENGTH,
      otpExpirationSeconds: OTP_EXPIRATION_SECONDS,
      otpResendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
      otpMaxAttempts: OTP_MAX_ATTEMPTS,
    },
    sms: {
      provider: SMS_PROVIDER,
      ...(SMS_OTP_ENDPOINT ? { otpEndpoint: SMS_OTP_ENDPOINT } : {}),
      ...(SMS_API_KEY ? { apiKey: SMS_API_KEY } : {}),
      ...(SMS_TEMPLATE_ID ? { templateId: SMS_TEMPLATE_ID } : {}),
      ...(SMS_SENDER ? { sender: SMS_SENDER } : {}),
      timeoutMs: SMS_TIMEOUT_MS,
      exposeDevelopmentOtp: SMS_DEVELOPMENT_EXPOSE_OTP === "true",
    },
    rateLimit: {
      provider: RATE_LIMIT_PROVIDER,
      ...(RATE_LIMIT_URL ? { url: RATE_LIMIT_URL } : {}),
      ...(RATE_LIMIT_TOKEN ? { token: RATE_LIMIT_TOKEN } : {}),
    },
    trustProxy: TRUST_PROXY,
    media: {
      provider: MEDIA_STORAGE_PROVIDER,
      ...(MEDIA_STORAGE_PROVIDER === "filesystem"
        ? {
            ...(MEDIA_STORAGE_ROOT
              ? { storageRoot: MEDIA_STORAGE_ROOT }
              : NODE_ENV === "production"
                ? {}
                : { storageRoot: ".media-development" }),
          }
        : MEDIA_STORAGE_PROVIDER === "local"
          ? { storageRoot: MEDIA_STORAGE_ROOT ?? MEDIA_LOCAL_DIRECTORY }
          : {}),
      publicBasePath: MEDIA_PUBLIC_BASE_PATH,
      maxFileSizeBytes: MEDIA_MAX_FILE_SIZE_BYTES,
      ...(MEDIA_STORAGE_PROVIDER === "s3"
        ? {
            s3: {
              endpoint: new URL(MEDIA_S3_ENDPOINT!),
              region: MEDIA_S3_REGION!,
              bucket: MEDIA_S3_BUCKET!,
              accessKeyId: MEDIA_S3_ACCESS_KEY_ID!,
              secretAccessKey: MEDIA_S3_SECRET_ACCESS_KEY!,
              publicBaseUrl: new URL(MEDIA_PUBLIC_BASE_URL!),
            },
          }
        : {}),
    },
  };
}

let cachedEnvironment: AppEnvironment | undefined;
let cachedPublicEnvironment: PublicEnvironment | undefined;
let cachedOperationalEnvironment: OperationalEnvironment | undefined;
let cachedSessionCookieEnvironment: SessionCookieEnvironment | undefined;

export function getPublicEnvironment(): PublicEnvironment {
  cachedPublicEnvironment ??= parsePublicEnvironment(process.env);
  return cachedPublicEnvironment;
}

export function getOperationalEnvironment(): OperationalEnvironment {
  cachedOperationalEnvironment ??= parseOperationalEnvironment(process.env);
  return cachedOperationalEnvironment;
}

export function getSessionCookieEnvironment(): SessionCookieEnvironment {
  cachedSessionCookieEnvironment ??= parseSessionCookieEnvironment(process.env);
  return cachedSessionCookieEnvironment;
}

export function getEnvironment(): AppEnvironment {
  cachedEnvironment ??= parseEnvironment(process.env);
  return cachedEnvironment;
}
