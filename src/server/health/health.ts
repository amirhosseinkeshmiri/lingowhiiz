import type { AppEnvironment } from "@/config/env";

type HealthStatus = {
  status: "ok" | "ready";
  timestamp: string;
  version?: string;
};

function createStatus(
  status: HealthStatus["status"],
  environment: AppEnvironment,
): HealthStatus {
  return {
    status,
    timestamp: new Date().toISOString(),
    ...(environment.appVersion === undefined
      ? {}
      : { version: environment.appVersion }),
  };
}

export function getLiveness(environment: AppEnvironment): HealthStatus {
  return createStatus("ok", environment);
}

export function getReadiness(environment: AppEnvironment): HealthStatus {
  // No external runtime dependency exists in Phase 1, so process readiness is sufficient.
  return createStatus("ready", environment);
}
