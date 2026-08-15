import "server-only";
import { RateLimitError } from "@/server/errors/app-error";

type Entry = { count: number; resetAt: number };
export interface RateLimiter {
  consume(
    key: string,
    limit: number,
    windowSeconds: number,
  ): Promise<{ remaining: number; retryAfterSeconds: number }>;
}

export class MemoryRateLimiter implements RateLimiter {
  private readonly entries = new Map<string, Entry>();
  constructor(private readonly maximumEntries = 10_000) {
    if (!Number.isInteger(maximumEntries) || maximumEntries < 1)
      throw new TypeError("maximumEntries must be a positive integer.");
  }

  private pruneExpired(now: number) {
    for (const [key, entry] of this.entries) {
      if (entry.resetAt <= now) this.entries.delete(key);
    }
  }

  async consume(key: string, limit: number, windowSeconds: number) {
    const now = Date.now();
    const current = this.entries.get(key);
    if (!current && this.entries.size >= this.maximumEntries) {
      this.pruneExpired(now);
      if (this.entries.size >= this.maximumEntries)
        throw new RateLimitError(
          "درخواست‌های زیادی ارسال شده است. کمی بعد دوباره تلاش کنید.",
          1,
        );
    }
    const entry =
      !current || current.resetAt <= now
        ? { count: 0, resetAt: now + windowSeconds * 1000 }
        : current;
    entry.count += 1;
    this.entries.set(key, entry);
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((entry.resetAt - now) / 1000),
    );
    if (entry.count > limit)
      throw new RateLimitError(
        "درخواست‌های زیادی ارسال شده است. کمی بعد دوباره تلاش کنید.",
        retryAfterSeconds,
      );
    return { remaining: limit - entry.count, retryAfterSeconds };
  }
  clear() {
    this.entries.clear();
  }

  entryCount() {
    return this.entries.size;
  }
}

export const rateLimiter = new MemoryRateLimiter();
