import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/public";
import { officialBrand } from "@/config/brand";
import { getPublicEnvironment } from "@/config/env";
import { deriveBlogMetadata } from "@/features/content/domain/validation";
import { formatContentDate } from "@/features/content/domain/presentation";
import { getPublishedBlogPost } from "@/features/content/infrastructure/queries";
import { SafeMarkdown } from "@/features/content/presentation/safe-markdown";
import { cachePublicData } from "@/server/cache/public-data";

const getCachedPublishedBlogPost = cachePublicData(
  getPublishedBlogPost,
  "published-blog-post",
);
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getCachedPublishedBlogPost(slug);
  if (!post)
    return { title: "مقاله پیدا نشد", robots: { index: false, follow: false } };
  const meta = deriveBlogMetadata(post);
  const canonical = new URL(
    `/blog/${post.slug}`,
    getPublicEnvironment().appUrl,
  );
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: canonical,
      siteName: officialBrand.englishName,
      locale: "fa_IR",
      type: "article",
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getCachedPublishedBlogPost(slug);
  if (!post) notFound();
  return (
    <article className="content-article ui-container">
      <Breadcrumbs
        items={[
          { label: "خانه", href: "/" },
          { label: "مجله", href: "/blog" },
          { label: post.title },
        ]}
      />
      <header>
        <p className="home-eyebrow">مجلهٔ لینگوویز</p>
        <h1>{post.title}</h1>
        <p className="content-article__excerpt">{post.excerpt}</p>
        {post.publishedAt ? (
          <time dateTime={post.publishedAt.toISOString()}>
            {formatContentDate(post.publishedAt)}
          </time>
        ) : null}
      </header>
      <SafeMarkdown source={post.body} />
    </article>
  );
}
