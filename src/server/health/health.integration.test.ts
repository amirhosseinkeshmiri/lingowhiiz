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

  it("reports readiness after a successful database check", async () => {
    await expect(
      getReadiness(environment, async () => {}),
    ).resolves.toMatchObject({
      body: { status: "ready", version: "test-build" },
      statusCode: 200,
    });
  });

  it("fails safely when the database is unavailable", async () => {
    const result = await getReadiness(environment, async () => {
      throw new Error("postgresql://user:secret@db/internal");
    });
    expect(result).toMatchObject({
      body: { status: "unavailable" },
      statusCode: 503,
    });
    expect(JSON.stringify(result)).not.toContain("secret");
  });

  it("bounds slow database checks", async () => {
    const result = await getReadiness(
      environment,
      () => new Promise(() => {}),
      5,
    );
    expect(result.statusCode).toBe(503);
  });
});
