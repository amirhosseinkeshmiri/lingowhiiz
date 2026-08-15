import { describe, expect, it } from "vitest";

import robots from "./robots";

describe("robots", () => {
  it("allows public pages and keeps private surfaces out of crawl paths", () => {
    const result = robots();
    expect(result.rules).toEqual(
      expect.objectContaining({
        userAgent: "*",
        allow: "/",
        disallow: expect.arrayContaining([
          "/account",
          "/admin",
          "/api/",
          "/design-system",
          "/placement-test/attempts/",
        ]),
      }),
    );
    expect(result.sitemap).toBe("http://localhost:3000/sitemap.xml");
    expect(result.host).toBe("http://localhost:3000");
  });
});
