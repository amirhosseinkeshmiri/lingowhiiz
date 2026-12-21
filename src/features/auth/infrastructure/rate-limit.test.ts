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

  it("reports the remaining window without extending it on blocked requests", async () => {
    vi.useFakeTimers();
    const limiter = new MemoryRateLimiter();
    for (let i = 0; i < 3; i++) await limiter.consume("phone", 3, 900);
    vi.advanceTimersByTime(600000);
    await expect(limiter.consume("phone", 3, 900)).rejects.toMatchObject({
      retryAfterSeconds: 300,
    });
    vi.advanceTimersByTime(300000);
    await expect(limiter.consume("phone", 3, 900)).resolves.toMatchObject({
      remaining: 2,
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
