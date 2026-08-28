import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { proxy } from "./proxy";

describe("public Branch proxy", () => {
  it("returns a real non-indexable 404 without Branch content by default", async () => {
    const response = proxy(
      new NextRequest("http://localhost/branches/example"),
    );
    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.text();
    expect(body).toContain("صفحه پیدا نشد");
    expect(body).not.toContain("شعب لینگوویز");
  });
});
