import { afterEach, describe, expect, it, vi } from "vitest";

import { MemoryRateLimiter } from "./rate-limit";

describe("MemoryRateLimiter", () => {
  afterEach(() => vi.useRealTimers());

  it("enforces request windows", async () => {
    const limiter = new MemoryRateLimiter();
    await expect(limiter.consume("key", 1, 60)).resolves.toMatchObject({
      remaining: 0,
    });
    await expect(limiter.consume("key", 1, 60)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
  });

  it("bounds unique identities and fails closed when capacity is exhausted", async () => {
    const limiter = new MemoryRateLimiter(2);
    await limiter.consume("one", 2, 60);
    await limiter.consume("two", 2, 60);

    await expect(limiter.consume("three", 2, 60)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
    expect(limiter.entryCount()).toBe(2);
  });

  it("reclaims expired entries before rejecting a new identity", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-15T00:00:00Z"));
    const limiter = new MemoryRateLimiter(1);
    await limiter.consume("expired", 1, 1);
    vi.advanceTimersByTime(1_001);

    await expect(limiter.consume("replacement", 1, 1)).resolves.toBeDefined();
    expect(limiter.entryCount()).toBe(1);
  });
});
