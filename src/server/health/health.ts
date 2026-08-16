import type { OperationalEnvironment } from "@/config/env";

type HealthStatus = {
  status: "ok" | "ready" | "unavailable";
  timestamp: string;
  version?: string;
};

function createStatus(
  status: HealthStatus["status"],
  environment: Pick<OperationalEnvironment, "appVersion">,
): HealthStatus {
  return {
    status,
    timestamp: new Date().toISOString(),
    ...(environment.appVersion === undefined
      ? {}
      : { version: environment.appVersion }),
  };
}

export function getLiveness(
  environment: Pick<OperationalEnvironment, "appVersion">,
): HealthStatus {
  return createStatus("ok", environment);
}

export async function getReadiness(
  environment: Pick<OperationalEnvironment, "appVersion">,
  checkDatabase: () => Promise<void>,
  timeoutMs = 2_000,
): Promise<{ body: HealthStatus; statusCode: 200 | 503 }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      checkDatabase(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Database readiness timed out.")),
          timeoutMs,
        );
      }),
    ]);
    return { body: createStatus("ready", environment), statusCode: 200 };
  } catch {
    return { body: createStatus("unavailable", environment), statusCode: 503 };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
