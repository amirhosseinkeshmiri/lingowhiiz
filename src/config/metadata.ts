import "server-only";

import type { Metadata } from "next";

import { officialBrand } from "./brand";
import { getPublicEnvironment } from "./env";

export function createPublicMetadata({
  title,
  description,
  path,
  robots,
}: {
  title: string;
  description: string;
  path: `/${string}` | "/";
  robots?: Metadata["robots"];
}): Metadata {
  const canonical = new URL(path, getPublicEnvironment().appUrl);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: officialBrand.englishName,
      locale: "fa_IR",
      type: "website",
    },
    twitter: { card: "summary", title, description },
    ...(robots ? { robots } : {}),
  };
}
