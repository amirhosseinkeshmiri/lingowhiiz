import type { Metadata } from "next";

import { PublicPage } from "@/components/public";
import { createPublicMetadata } from "@/config/metadata";
import { publicRoutes } from "@/config/public-site";

export function generateMetadata(): Metadata {
  return createPublicMetadata({
    title: publicRoutes.about.label,
    description: publicRoutes.about.description,
    path: "/about",
  });
}

export default function Page() {
  return (
    <PublicPage
      title={publicRoutes.about.label}
      description={publicRoutes.about.description}
    />
  );
}
