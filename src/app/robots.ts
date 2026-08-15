import type { MetadataRoute } from "next";

import { getPublicEnvironment } from "@/config/env";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getPublicEnvironment().appUrl;
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/account",
        "/admin",
        "/api/",
        "/design-system",
        "/placement-test/attempts/",
        "/placement-test/results/",
        "/placement-test/start/",
      ],
    },
    sitemap: new URL("/sitemap.xml", baseUrl).href,
    host: baseUrl.origin,
  };
}
