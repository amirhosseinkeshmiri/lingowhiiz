import Link from "next/link";

import { publicSite } from "@/config/public-site";

export function Brand({ surface = "light" }: { surface?: "light" | "dark" }) {
  return (
    <Link
      className={`public-brand public-brand--${surface}`}
      href="/"
      aria-label={`${publicSite.brandName} — صفحهٔ اصلی`}
    >
      <span className="public-brand__symbol" aria-hidden="true">
        ل
      </span>
      <span className="public-brand__name">{publicSite.brandName}</span>
    </Link>
  );
}
