import { describe, expect, it } from "vitest";

import { isValidRequestId, resolveRequestId } from "./request-id";

describe("request IDs", () => {
  it("accepts a constrained upstream identifier", () => {
    expect(resolveRequestId("request-1234")).toBe("request-1234");
  });

  it("rejects unsafe or oversized input and generates a UUID", () => {
    const generated = resolveRequestId("bad value\nheader");
    expect(isValidRequestId(generated)).toBe(true);
    expect(generated).not.toContain("bad value");
  });
});
