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
  async consume(key: string, limit: number, windowSeconds: number) {
    const now = Date.now();
    const current = this.entries.get(key);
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
}

export const rateLimiter = new MemoryRateLimiter();
