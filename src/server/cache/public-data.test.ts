import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  unstable_cache:
    (callback: (...arguments_: unknown[]) => Promise<unknown>) =>
    (...arguments_: unknown[]) =>
      callback(...arguments_),
}));

import { cachePublicData } from "./public-data";

describe("public data cache", () => {
  it("preserves Prisma-compatible bigint and date values", async () => {
    const loadedAt = new Date("2026-08-10T10:00:00.000Z");
    const load = cachePublicData(
      async (slug: string) => ({
        slug,
        priceMinor: 12_500_000n,
        loadedAt,
        optional: undefined,
        nested: [{ publishedAt: loadedAt }],
      }),
      "public-data-test",
    );

    await expect(load("english-a1")).resolves.toEqual({
      slug: "english-a1",
      priceMinor: 12_500_000n,
      loadedAt,
      optional: undefined,
      nested: [{ publishedAt: loadedAt }],
    });
  });
});
