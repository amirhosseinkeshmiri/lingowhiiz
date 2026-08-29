import type { Metadata } from "next";

import { officialBrand } from "@/config/brand";
import { getPublicEnvironment } from "@/config/env";
import {
  getPublishedCourseCategories,
  getPublishedCourseLanguages,
} from "@/features/catalog/infrastructure/queries";
import {
  getPublishedFaqItems,
  getPublishedTestimonials,
} from "@/features/content/infrastructure/queries";
import {
  FaqPreview,
  FinalCta,
  HeroSection,
  LanguagesRail,
  LearningExperience,
  LearningPaths,
  PlacementCta,
  TrustSection,
  WhyLingowhiz,
} from "@/features/homepage/presentation";
import { cachePublicData } from "@/server/cache/public-data";

import "./homepage.css";

const getCachedHomepageCategories = cachePublicData(
  getPublishedCourseCategories,
  "homepage-course-categories",
);
const getCachedHomepageLanguages = cachePublicData(
  getPublishedCourseLanguages,
  "homepage-course-languages",
);
const getCachedHomepageTestimonials = cachePublicData(
  getPublishedTestimonials,
  "homepage-testimonials",
);
const getCachedHomepageFaqs = cachePublicData(
  getPublishedFaqItems,
  "homepage-faq-items",
);

export const dynamic = "force-dynamic";

const title = "آکادمی زبان لینگوویز | یادگیری هوشمند زبان";
const description =
  "یادگیری آنلاین، حضوری و خصوصی زبان در لینگوویز؛ با مسیر آموزشی متناسب، مدرس‌های حرفه‌ای و تعیین سطح آنلاین.";

export function generateMetadata(): Metadata {
  const canonical = new URL("/", getPublicEnvironment().appUrl);
  const socialImage = new URL("/og.png", canonical);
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
      images: [
        {
          url: socialImage,
          width: 1730,
          height: 909,
          alt: "یادگیری هوشمند زبان در لینگوویز",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [socialImage],
    },
  };
}

function JsonLd() {
  const appUrl = getPublicEnvironment().appUrl;
  const url = new URL("/", appUrl).href;
  const data = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: officialBrand.persianName,
    alternateName: officialBrand.englishName,
    url,
    logo: new URL(officialBrand.logoPath, appUrl).href,
    description,
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export default async function Home() {
  const [categories, languages, testimonials, faqItems] = await Promise.all([
    getCachedHomepageCategories(6),
    getCachedHomepageLanguages(12),
    getCachedHomepageTestimonials(4),
    getCachedHomepageFaqs(),
  ]);

  return (
    <>
      <JsonLd />
      <HeroSection />
      <LanguagesRail languages={languages} />
      <LearningPaths categories={categories} />
      <LearningExperience />
      <PlacementCta />
      <WhyLingowhiz />
      <TrustSection testimonials={testimonials} />
      <FaqPreview items={faqItems.slice(0, 5)} />
      <FinalCta />
    </>
  );
}
