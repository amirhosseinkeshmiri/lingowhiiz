import type { NextConfig } from "next";

import { mediaServerActionBodySizeLimit } from "./src/config/media-upload";

export function configuredServerActionOrigins(
  appUrl = process.env.APP_URL,
): string[] {
  if (!appUrl) return [];
  try {
    const url = new URL(appUrl);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    )
      return [];
    return [url.host];
  } catch {
    return [];
  }
}

function configuredMediaUrl() {
  if (process.env.MEDIA_STORAGE_PROVIDER !== "s3") return undefined;
  const value = process.env.MEDIA_PUBLIC_BASE_URL;
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return undefined;
    return url;
  } catch {
    return undefined;
  }
}

export function buildSecurityHeaders(nodeEnvironment = process.env.NODE_ENV) {
  const production = nodeEnvironment === "production";
  const mediaUrl = configuredMediaUrl();
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${production ? "" : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${mediaUrl ? ` ${mediaUrl.origin}` : ""}`,
    "font-src 'self' data:",
    `connect-src 'self'${production ? "" : " ws: wss:"}`,
    "media-src 'self'",
    "worker-src 'self' blob:",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "manifest-src 'self'",
    ...(production ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  return [
    { key: "Content-Security-Policy", value: policy },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), geolocation=(), microphone=(), payment=(), usb=()",
    },
    ...(production
      ? [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000",
          },
        ]
      : []),
  ];
}

const privatePageHeaders = [
  { key: "Cache-Control", value: "no-store, private" },
  { key: "Pragma", value: "no-cache" },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    remotePatterns: configuredMediaUrl()
      ? [
          {
            protocol: configuredMediaUrl()!.protocol.replace(":", "") as
              "http" | "https",
            hostname: configuredMediaUrl()!.hostname,
            ...(configuredMediaUrl()!.port
              ? { port: configuredMediaUrl()!.port }
              : {}),
            pathname: `${configuredMediaUrl()!.pathname.replace(/\/$/, "")}/**`,
          },
        ]
      : [],
  },
  typescript: {
    tsconfigPath: "tsconfig.build.json",
  },
  experimental: {
    // Runflare exposes many host CPUs to a memory-limited build container.
    // Bound Next's page-data worker pool so aggregate child-process memory stays predictable.
    cpus: 4,
    serverActions: {
      allowedOrigins: configuredServerActionOrigins(),
      bodySizeLimit: mediaServerActionBodySizeLimit(
        process.env.MEDIA_MAX_FILE_SIZE_BYTES,
      ),
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: buildSecurityHeaders(),
      },
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      ...[
        "/login",
        "/account/:path*",
        "/admin/:path*",
        "/placement-test/start/:path*",
        "/placement-test/attempts/:path*",
        "/placement-test/results/:path*",
      ].map((source) => ({ source, headers: privatePageHeaders })),
    ];
  },
};

export default nextConfig;
