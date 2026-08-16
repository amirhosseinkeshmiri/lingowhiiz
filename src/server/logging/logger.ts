import "server-only";

import {
  getOperationalEnvironment,
  type OperationalEnvironment,
} from "../../config/env";

export type LogLevel = "debug" | "info" | "warn" | "error";
export type LogMetadata = Readonly<Record<string, unknown>>;

const sensitiveKeyPattern =
  /authorization|cookie|password|passcode|secret|session|token|otp|api[-_]?key|phone|email|recipient|database[-_]?url|direct[-_]?url|connection[-_]?string|message|request[-_]?body|article[-_]?body|testimonial|quote/i;
const levelPriority: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

export function redactMetadata(
  value: unknown,
  seen = new WeakSet<object>(),
): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactMetadata(item, seen));
  }

  if (value !== null && typeof value === "object") {
    if (seen.has(value)) return "[Circular]";
    seen.add(value);

    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [
        key,
        sensitiveKeyPattern.test(key)
          ? "[REDACTED]"
          : redactMetadata(nestedValue, seen),
      ]),
    );
  }

  return value;
}

export interface Logger {
  debug(message: string, metadata?: LogMetadata): void;
  info(message: string, metadata?: LogMetadata): void;
  warn(message: string, metadata?: LogMetadata): void;
  error(message: string, metadata?: LogMetadata): void;
}

export type LogTransport = (entry: Readonly<Record<string, unknown>>) => void;

export function createLogger(
  transport: LogTransport = defaultTransport,
  environment: OperationalEnvironment = getOperationalEnvironment(),
): Logger {
  const configuredLevel = environment.logLevel;

  const write = (
    level: LogLevel,
    message: string,
    metadata: LogMetadata = {},
  ) => {
    if (levelPriority[level] < levelPriority[configuredLevel]) return;

    transport({
      timestamp: new Date().toISOString(),
      level,
      message,
      environment: environment.nodeEnv,
      ...(environment.appVersion === undefined
        ? {}
        : { version: environment.appVersion }),
      metadata: redactMetadata(metadata),
    });
  };

  return {
    debug: (message, metadata) => write("debug", message, metadata),
    info: (message, metadata) => write("info", message, metadata),
    warn: (message, metadata) => write("warn", message, metadata),
    error: (message, metadata) => write("error", message, metadata),
  };
}

function defaultTransport(entry: Readonly<Record<string, unknown>>): void {
  process.stdout.write(`${JSON.stringify(entry)}\n`);
}
