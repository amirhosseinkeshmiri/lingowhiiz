import Image from "next/image";
import Link from "next/link";

import { officialBrand } from "@/config/brand";

export function Brand({ surface = "light" }: { surface?: "light" | "dark" }) {
  return (
    <Link
      className={`public-brand public-brand--${surface}`}
      href="/"
      aria-label={`${officialBrand.englishName} — ${officialBrand.persianName} — صفحهٔ اصلی`}
    >
      <Image
        className="public-brand__logo"
        src={officialBrand.logoPath}
        width={500}
        height={500}
        sizes="(min-width: 1024px) 80px, 72px"
        loading={surface === "light" ? "eager" : "lazy"}
        alt=""
      />
    </Link>
  );
}
