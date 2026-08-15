import type { Metadata } from "next";
import Link from "next/link";

import { Breadcrumbs } from "@/components/public";
import { createPublicMetadata } from "@/config/metadata";
import {
  publicBlogFilterSchema,
  parseContentSearchParams,
} from "@/features/content/domain/filters";
import { formatContentDate } from "@/features/content/domain/presentation";
import { blogCategories } from "@/features/content/domain/validation";
import { getPublishedBlogPosts } from "@/features/content/infrastructure/queries";
import { cachePublicData } from "@/server/cache/public-data";

const getCachedPublishedBlogPosts = cachePublicData(
  getPublishedBlogPosts,
  "published-blog-posts",
);
export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const raw = parseContentSearchParams(await searchParams);
  const filters = publicBlogFilterSchema.parse(raw);
  const knownKeys = new Set(["category", "page"]);
  const hasUnknownParameter = Object.keys(raw).some(
    (key) => !knownKeys.has(key),
  );
  const filtered = Boolean(filters.category) || hasUnknownParameter;
  const path =
    filters.page > 1 && !filtered
      ? (`/blog?page=${filters.page}` as const)
      : "/blog";
  return createPublicMetadata({
    title: "مجلهٔ آموزشی",
    description:
      "مقاله‌های آموزشی منتشرشدهٔ لینگوویز دربارهٔ یادگیری و کاربرد زبان.",
    path,
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  });
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = parseContentSearchParams(await searchParams);
  const filters = publicBlogFilterSchema.parse(raw);
  const result = await getCachedPublishedBlogPosts(filters);
  const pageHref = (page: number) => {
    const params = new URLSearchParams(raw as Record<string, string>);
    params.set("page", String(page));
    return `/blog?${params}`;
  };
  return (
    <div className="content-page ui-container">
      <Breadcrumbs
        items={[
          { label: "خانه", href: "/" },
          { label: "مجله", href: "/blog" },
        ]}
      />
      <header className="content-hero">
        <p className="home-eyebrow">مجلهٔ لینگوویز</p>
        <h1>مقاله‌های آموزشی</h1>
        <p>فقط مطالب بازبینی‌شده و منتشرشده در این فهرست نمایش داده می‌شوند.</p>
      </header>
      <nav className="content-category-nav" aria-label="دسته‌های مقاله">
        <Link
          href="/blog"
          aria-current={!filters.category ? "page" : undefined}
        >
          همه
        </Link>
        {Object.entries(blogCategories).map(([key, label]) => (
          <Link
            key={key}
            href={`/blog?category=${key}`}
            aria-current={filters.category === key ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {result.items.length ? (
        <div className="content-card-grid">
          {result.items.map((post) => (
            <article className="content-card" key={post.slug}>
              <p className="content-card__meta">
                {post.category
                  ? blogCategories[post.category as keyof typeof blogCategories]
                  : "مقاله"}{" "}
                ·{" "}
                {post.publishedAt ? formatContentDate(post.publishedAt) : null}
              </p>
              <h2>
                <Link href={`/blog/${post.slug}`}>{post.title}</Link>
              </h2>
              <p>{post.excerpt}</p>
              <Link className="home-text-link" href={`/blog/${post.slug}`}>
                خواندن مقاله <span aria-hidden="true">←</span>
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="content-empty">
          <h2>هنوز مقاله‌ای منتشر نشده است</h2>
          <p>
            پس از انتشار محتوای تأییدشده، مقاله‌ها در این صفحه نمایش داده
            می‌شوند.
          </p>
        </div>
      )}
      {result.pageCount > 1 ? (
        <nav className="content-pagination" aria-label="صفحه‌بندی مقاله‌ها">
          {result.page <= 1 ? (
            <span className="pagination-disabled">صفحه قبل</span>
          ) : (
            <Link href={pageHref(result.page - 1)}>صفحه قبل</Link>
          )}
          <span aria-current="page">
            صفحه {result.page.toLocaleString("fa-IR")} از{" "}
            {result.pageCount.toLocaleString("fa-IR")}
          </span>
          {result.page >= result.pageCount ? (
            <span className="pagination-disabled">صفحه بعد</span>
          ) : (
            <Link href={pageHref(result.page + 1)}>صفحه بعد</Link>
          )}
        </nav>
      ) : null}
    </div>
  );
}
