-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "CourseMode" AS ENUM ('ONLINE', 'IN_PERSON', 'PRIVATE', 'HYBRID');

-- CreateEnum
CREATE TYPE "RegistrationStatus" AS ENUM ('CLOSED', 'CONTACT', 'OPEN');

-- CreateEnum
CREATE TYPE "PricingType" AS ENUM ('UNSET', 'FIXED', 'CONTACT');

-- CreateEnum
CREATE TYPE "ScheduleStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MediaStatus" AS ENUM ('DRAFT', 'READY', 'ARCHIVED');

-- CreateTable
CREATE TABLE "course_categories" (
    "id" UUID NOT NULL,
    "key" VARCHAR(80) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "englishTitle" VARCHAR(160),
    "slug" VARCHAR(120) NOT NULL,
    "shortDescription" VARCHAR(320),
    "description" TEXT,
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "publishedAt" TIMESTAMPTZ(3),
    "archivedAt" TIMESTAMPTZ(3),

    CONSTRAINT "course_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "courses" (
    "id" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "shortDescription" VARCHAR(420),
    "fullDescription" TEXT,
    "goal" TEXT,
    "audience" VARCHAR(320),
    "suitableAgeText" VARCHAR(160),
    "language" VARCHAR(80),
    "level" VARCHAR(120),
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "registrationStatus" "RegistrationStatus" NOT NULL DEFAULT 'CLOSED',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "durationText" VARCHAR(160),
    "sessionCount" INTEGER,
    "capacity" INTEGER,
    "pricingType" "PricingType" NOT NULL DEFAULT 'UNSET',
    "priceMinor" BIGINT,
    "discountPriceMinor" BIGINT,
    "currency" CHAR(3),
    "registrationInstructions" TEXT,
    "coverMediaId" UUID,
    "seoTitle" VARCHAR(180),
    "seoDescription" VARCHAR(320),
    "publishedAt" TIMESTAMPTZ(3),
    "archivedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_mode_assignments" (
    "courseId" UUID NOT NULL,
    "mode" "CourseMode" NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "course_mode_assignments_pkey" PRIMARY KEY ("courseId","mode")
);

-- CreateTable
CREATE TABLE "course_schedules" (
    "id" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "branchId" UUID,
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "dayOfWeek" INTEGER NOT NULL,
    "startMinutes" INTEGER NOT NULL,
    "endMinutes" INTEGER NOT NULL,
    "timezone" VARCHAR(80) NOT NULL DEFAULT 'Asia/Tehran',
    "capacity" INTEGER,
    "status" "ScheduleStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "course_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_books" (
    "id" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "author" VARCHAR(160),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "course_books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_prerequisites" (
    "id" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "text" VARCHAR(500) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "course_prerequisites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_outcomes" (
    "id" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "text" VARCHAR(500) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "course_outcomes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_syllabus_items" (
    "id" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "course_syllabus_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instructors" (
    "id" UUID NOT NULL,
    "firstName" VARCHAR(100),
    "lastName" VARCHAR(120),
    "displayName" VARCHAR(180) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "shortBio" VARCHAR(420),
    "biography" TEXT,
    "experienceSummary" TEXT,
    "yearsOfExperience" INTEGER,
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "profileMediaId" UUID,
    "seoTitle" VARCHAR(180),
    "seoDescription" VARCHAR(320),
    "publishedAt" TIMESTAMPTZ(3),
    "archivedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "instructors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instructor_expertise" (
    "id" UUID NOT NULL,
    "instructorId" UUID NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "description" VARCHAR(500),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "instructor_expertise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instructor_certificates" (
    "id" UUID NOT NULL,
    "instructorId" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "issuer" VARCHAR(180),
    "issueYear" INTEGER,
    "credentialUrl" VARCHAR(500),
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "instructor_certificates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_instructors" (
    "courseId" UUID NOT NULL,
    "instructorId" UUID NOT NULL,
    "role" VARCHAR(120),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isLead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "course_instructors_pkey" PRIMARY KEY ("courseId","instructorId")
);

-- CreateTable
CREATE TABLE "branches" (
    "id" UUID NOT NULL,
    "key" VARCHAR(80) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "shortDescription" VARCHAR(420),
    "fullDescription" TEXT,
    "address" VARCHAR(500),
    "phone" VARCHAR(32),
    "email" VARCHAR(254),
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "mapUrl" VARCHAR(500),
    "businessHours" TEXT,
    "coverMediaId" UUID,
    "seoTitle" VARCHAR(180),
    "seoDescription" VARCHAR(320),
    "publishedAt" TIMESTAMPTZ(3),
    "archivedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL,
    "storageProvider" VARCHAR(40) NOT NULL,
    "storageKey" VARCHAR(300) NOT NULL,
    "publicUrl" VARCHAR(700) NOT NULL,
    "fileName" VARCHAR(240) NOT NULL,
    "mimeType" VARCHAR(80) NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "altText" VARCHAR(320),
    "caption" VARCHAR(500),
    "isDecorative" BOOLEAN NOT NULL DEFAULT false,
    "status" "MediaStatus" NOT NULL DEFAULT 'DRAFT',
    "createdByUserId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_gallery_items" (
    "courseId" UUID NOT NULL,
    "mediaId" UUID NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "course_gallery_items_pkey" PRIMARY KEY ("courseId","mediaId")
);

-- CreateIndex
CREATE UNIQUE INDEX "course_categories_key_key" ON "course_categories"("key");

-- CreateIndex
CREATE UNIQUE INDEX "course_categories_slug_key" ON "course_categories"("slug");

-- CreateIndex
CREATE INDEX "course_categories_status_sort_order_idx" ON "course_categories"("status", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "courses_slug_key" ON "courses"("slug");

-- CreateIndex
CREATE INDEX "courses_status_published_at_idx" ON "courses"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "courses_category_status_published_at_idx" ON "courses"("categoryId", "status", "publishedAt");

-- CreateIndex
CREATE INDEX "courses_featured_status_published_at_idx" ON "courses"("featured", "status", "publishedAt");

-- CreateIndex
CREATE INDEX "courses_cover_media_id_idx" ON "courses"("coverMediaId");

-- CreateIndex
CREATE INDEX "course_modes_mode_course_id_idx" ON "course_mode_assignments"("mode", "courseId");

-- CreateIndex
CREATE INDEX "course_schedules_course_start_date_idx" ON "course_schedules"("courseId", "startDate");

-- CreateIndex
CREATE INDEX "course_schedules_branch_start_date_idx" ON "course_schedules"("branchId", "startDate");

-- CreateIndex
CREATE INDEX "course_books_course_sort_order_idx" ON "course_books"("courseId", "sortOrder");

-- CreateIndex
CREATE INDEX "course_prerequisites_course_sort_order_idx" ON "course_prerequisites"("courseId", "sortOrder");

-- CreateIndex
CREATE INDEX "course_outcomes_course_sort_order_idx" ON "course_outcomes"("courseId", "sortOrder");

-- CreateIndex
CREATE INDEX "course_syllabus_course_sort_order_idx" ON "course_syllabus_items"("courseId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "instructors_slug_key" ON "instructors"("slug");

-- CreateIndex
CREATE INDEX "instructors_status_published_at_idx" ON "instructors"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "instructors_profile_media_id_idx" ON "instructors"("profileMediaId");

-- CreateIndex
CREATE INDEX "instructor_expertise_instructor_sort_order_idx" ON "instructor_expertise"("instructorId", "sortOrder");

-- CreateIndex
CREATE INDEX "instructor_certificates_public_sort_idx" ON "instructor_certificates"("instructorId", "isPublic", "sortOrder");

-- CreateIndex
CREATE INDEX "course_instructors_instructor_course_idx" ON "course_instructors"("instructorId", "courseId");

-- CreateIndex
CREATE INDEX "course_instructors_course_sort_order_idx" ON "course_instructors"("courseId", "sortOrder");

-- One lead instructor at most per course.
CREATE UNIQUE INDEX "course_instructors_one_lead_idx" ON "course_instructors"("courseId") WHERE "isLead" = true;

-- CreateIndex
CREATE UNIQUE INDEX "branches_key_key" ON "branches"("key");

-- CreateIndex
CREATE UNIQUE INDEX "branches_slug_key" ON "branches"("slug");

-- CreateIndex
CREATE INDEX "branches_status_published_at_idx" ON "branches"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "branches_cover_media_id_idx" ON "branches"("coverMediaId");

-- CreateIndex
CREATE UNIQUE INDEX "media_assets_storageKey_key" ON "media_assets"("storageKey");

-- CreateIndex
CREATE INDEX "media_assets_status_created_at_idx" ON "media_assets"("status", "createdAt");

-- CreateIndex
CREATE INDEX "media_assets_creator_created_at_idx" ON "media_assets"("createdByUserId", "createdAt");

-- CreateIndex
CREATE INDEX "course_gallery_media_id_idx" ON "course_gallery_items"("mediaId");

-- CreateIndex
CREATE INDEX "course_gallery_course_sort_order_idx" ON "course_gallery_items"("courseId", "sortOrder");

-- Domain invariants that remain valid regardless of application client.
ALTER TABLE "course_categories" ADD CONSTRAINT "course_categories_sort_order_check" CHECK ("sortOrder" >= 0);
ALTER TABLE "courses" ADD CONSTRAINT "courses_session_count_check" CHECK ("sessionCount" IS NULL OR "sessionCount" > 0);
ALTER TABLE "courses" ADD CONSTRAINT "courses_capacity_check" CHECK ("capacity" IS NULL OR "capacity" > 0);
ALTER TABLE "courses" ADD CONSTRAINT "courses_price_check" CHECK ("priceMinor" IS NULL OR "priceMinor" > 0);
ALTER TABLE "courses" ADD CONSTRAINT "courses_discount_check" CHECK ("discountPriceMinor" IS NULL OR ("discountPriceMinor" > 0 AND "priceMinor" IS NOT NULL AND "discountPriceMinor" < "priceMinor"));
ALTER TABLE "course_schedules" ADD CONSTRAINT "course_schedules_day_check" CHECK ("dayOfWeek" BETWEEN 0 AND 6);
ALTER TABLE "course_schedules" ADD CONSTRAINT "course_schedules_time_check" CHECK ("startMinutes" >= 0 AND "startMinutes" < 1440 AND "endMinutes" > "startMinutes" AND "endMinutes" <= 1440);
ALTER TABLE "course_schedules" ADD CONSTRAINT "course_schedules_date_check" CHECK ("endDate" IS NULL OR "endDate" >= "startDate");
ALTER TABLE "course_schedules" ADD CONSTRAINT "course_schedules_capacity_check" CHECK ("capacity" IS NULL OR "capacity" > 0);
ALTER TABLE "instructors" ADD CONSTRAINT "instructors_experience_check" CHECK ("yearsOfExperience" IS NULL OR "yearsOfExperience" > 0);
ALTER TABLE "instructor_certificates" ADD CONSTRAINT "instructor_certificates_issue_year_check" CHECK ("issueYear" IS NULL OR "issueYear" BETWEEN 1900 AND 2200);
ALTER TABLE "branches" ADD CONSTRAINT "branches_latitude_check" CHECK ("latitude" IS NULL OR "latitude" BETWEEN -90 AND 90);
ALTER TABLE "branches" ADD CONSTRAINT "branches_longitude_check" CHECK ("longitude" IS NULL OR "longitude" BETWEEN -180 AND 180);
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_size_check" CHECK ("fileSize" > 0);
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_dimensions_check" CHECK ("width" > 0 AND "height" > 0);

-- AddForeignKey
ALTER TABLE "courses" ADD CONSTRAINT "courses_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "course_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "courses" ADD CONSTRAINT "courses_coverMediaId_fkey" FOREIGN KEY ("coverMediaId") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_mode_assignments" ADD CONSTRAINT "course_mode_assignments_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_schedules" ADD CONSTRAINT "course_schedules_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_schedules" ADD CONSTRAINT "course_schedules_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_books" ADD CONSTRAINT "course_books_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_prerequisites" ADD CONSTRAINT "course_prerequisites_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_outcomes" ADD CONSTRAINT "course_outcomes_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_syllabus_items" ADD CONSTRAINT "course_syllabus_items_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "instructors" ADD CONSTRAINT "instructors_profileMediaId_fkey" FOREIGN KEY ("profileMediaId") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "instructor_expertise" ADD CONSTRAINT "instructor_expertise_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "instructors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "instructor_certificates" ADD CONSTRAINT "instructor_certificates_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "instructors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_instructors" ADD CONSTRAINT "course_instructors_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_instructors" ADD CONSTRAINT "course_instructors_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "instructors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branches" ADD CONSTRAINT "branches_coverMediaId_fkey" FOREIGN KEY ("coverMediaId") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_gallery_items" ADD CONSTRAINT "course_gallery_items_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_gallery_items" ADD CONSTRAINT "course_gallery_items_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
