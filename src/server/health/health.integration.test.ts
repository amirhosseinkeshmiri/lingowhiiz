import { describe, expect, it } from "vitest";

import type { AppEnvironment } from "@/config/env";

import { getLiveness, getReadiness } from "./health";

const environment: AppEnvironment = {
  nodeEnv: "test",
  appUrl: new URL("http://localhost:3000"),
  logLevel: "error",
  appVersion: "test-build",
};

describe("health status", () => {
  it("reports process liveness without fake dependencies", () => {
    expect(getLiveness(environment)).toMatchObject({
      status: "ok",
      version: "test-build",
    });
  });

  it("reports readiness without claiming a database check", () => {
    expect(getReadiness(environment)).toMatchObject({
      status: "ready",
      version: "test-build",
    });
  });
});
