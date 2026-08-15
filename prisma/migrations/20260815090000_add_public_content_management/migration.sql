-- CreateTable
CREATE TABLE "blog_posts" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "excerpt" VARCHAR(420) NOT NULL,
    "body" TEXT NOT NULL,
    "category" VARCHAR(40),
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMPTZ(3),
    "seoTitle" VARCHAR(70),
    "seoDescription" VARCHAR(170),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "blog_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "faq_items" (
    "id" UUID NOT NULL,
    "question" VARCHAR(240) NOT NULL,
    "answer" VARCHAR(4000) NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "faq_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "testimonials" (
    "id" UUID NOT NULL,
    "quote" VARCHAR(1200) NOT NULL,
    "displayName" VARCHAR(120),
    "context" VARCHAR(180),
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "occurredAt" DATE,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "testimonials_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "blog_posts_slug_key" ON "blog_posts"("slug");
CREATE INDEX "blog_posts_status_published_at_idx" ON "blog_posts"("status", "publishedAt", "id");
CREATE INDEX "blog_posts_category_status_published_idx" ON "blog_posts"("category", "status", "publishedAt");
CREATE INDEX "faq_items_status_sort_order_idx" ON "faq_items"("status", "sortOrder", "id");
CREATE INDEX "testimonials_status_sort_order_idx" ON "testimonials"("status", "sortOrder", "id");

-- Domain checks that Prisma cannot express
ALTER TABLE "blog_posts"
  ADD CONSTRAINT "blog_posts_slug_format_check"
    CHECK ("slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  ADD CONSTRAINT "blog_posts_category_check"
    CHECK ("category" IS NULL OR "category" IN ('grammar', 'vocabulary', 'speaking', 'ielts', 'kids', 'business-english', 'learning-tips')),
  ADD CONSTRAINT "blog_posts_content_length_check"
    CHECK (char_length("title") BETWEEN 3 AND 180 AND char_length("excerpt") BETWEEN 20 AND 420 AND char_length("body") BETWEEN 40 AND 50000),
  ADD CONSTRAINT "blog_posts_publication_timestamp_check"
    CHECK (("status" = 'PUBLISHED') = ("publishedAt" IS NOT NULL));

ALTER TABLE "faq_items"
  ADD CONSTRAINT "faq_items_content_length_check"
    CHECK (char_length("question") BETWEEN 5 AND 240 AND char_length("answer") BETWEEN 10 AND 4000),
  ADD CONSTRAINT "faq_items_sort_order_check"
    CHECK ("sortOrder" BETWEEN 0 AND 10000);

ALTER TABLE "testimonials"
  ADD CONSTRAINT "testimonials_content_length_check"
    CHECK (char_length("quote") BETWEEN 10 AND 1200),
  ADD CONSTRAINT "testimonials_sort_order_check"
    CHECK ("sortOrder" BETWEEN 0 AND 10000);
