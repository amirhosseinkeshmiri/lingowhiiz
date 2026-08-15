import Link from "next/link";

import { getPublicEnvironment } from "@/config/env";

import { StructuredData } from "./structured-data";

export type BreadcrumbItem = { label: string; href?: string };

export function Breadcrumbs({ items }: { items: readonly BreadcrumbItem[] }) {
  const baseUrl = getPublicEnvironment().appUrl;
  const structuredItems = items.flatMap((item, index) =>
    item.href
      ? [
          {
            "@type": "ListItem",
            position: index + 1,
            name: item.label,
            item: new URL(item.href, baseUrl).href,
          },
        ]
      : [],
  );
  return (
    <>
      {structuredItems.length === items.length ? (
        <StructuredData
          data={{
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: structuredItems,
          }}
        />
      ) : null}
      <nav className="breadcrumbs" aria-label="مسیر صفحه">
        <ol>
          {items.map((item, index) => {
            const current = index === items.length - 1;
            return (
              <li key={`${item.label}-${index}`}>
                {item.href && !current ? (
                  <Link href={item.href}>{item.label}</Link>
                ) : (
                  <span aria-current={current ? "page" : undefined}>
                    {item.label}
                  </span>
                )}
                {!current ? (
                  <span className="breadcrumbs__separator" aria-hidden="true">
                    ←
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
