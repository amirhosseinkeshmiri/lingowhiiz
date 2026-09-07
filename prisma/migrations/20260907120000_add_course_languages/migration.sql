-- Course Languages are separate from audience/purpose Course Categories.
-- languageId is intentionally nullable until existing Courses are assigned manually.
CREATE TABLE "course_languages" (
    "id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "imagePath" VARCHAR(240) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "course_languages_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "course_languages_image_path_check" CHECK ("imagePath" ~ '^/images/langs/[a-z0-9]+([._-][a-z0-9]+)*\.(png|webp)$'),
    CONSTRAINT "course_languages_sort_order_check" CHECK ("sortOrder" >= 0 AND "sortOrder" <= 10000)
);

ALTER TABLE "courses" ADD COLUMN "languageId" UUID;

CREATE UNIQUE INDEX "course_languages_slug_key" ON "course_languages"("slug");
CREATE INDEX "course_languages_active_sort_idx" ON "course_languages"("isActive", "sortOrder", "id");
CREATE INDEX "courses_language_status_published_at_idx" ON "courses"("languageId", "status", "publishedAt");
CREATE INDEX "courses_language_category_status_idx" ON "courses"("languageId", "categoryId", "status");

ALTER TABLE "courses"
    ADD CONSTRAINT "courses_languageId_fkey"
    FOREIGN KEY ("languageId") REFERENCES "course_languages"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
