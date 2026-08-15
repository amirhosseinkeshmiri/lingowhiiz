import { describe, expect, it } from "vitest";

import { assertSameOriginHeaders } from "./same-origin";

describe("same-origin mutation protection", () => {
  it("accepts the configured application origin", () => {
    expect(() =>
      assertSameOriginHeaders(new Headers({ origin: "http://localhost:3000" })),
    ).not.toThrow();
  });

  it.each([undefined, "https://evil.example", "not-a-url"])(
    "rejects absent, foreign, or malformed origin %s",
    (origin) => {
      const headers = new Headers(origin ? { origin } : {});
      expect(() => assertSameOriginHeaders(headers)).toThrow();
    },
  );
});
