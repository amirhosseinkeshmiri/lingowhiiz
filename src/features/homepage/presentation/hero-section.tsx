import Image from "next/image";
import Link from "next/link";

import { publicRoutes } from "@/config/public-site";
import { getSystemFlagById } from "@/features/catalog/domain/course-language";

import { hero } from "../content/homepage-content";
import { HeroBackgroundSlideshow } from "./hero-background-slideshow";

const heroLanguages = [
  { label: "انگلیسی", image: "/images/langs/english.svg.webp" },
  { label: "آلمانی", image: "/images/langs/deutch.svg.webp" },
  { label: "فرانسوی", image: "/images/langs/french.svg.webp" },
  { label: "ترکی استانبولی", image: getSystemFlagById("tr")?.path ?? null },
  { label: "اسپانیایی", image: "/images/langs/spanish.svg.webp" },
] as const;

export function HeroSection() {
  return (
    <section className="home-hero" aria-labelledby="home-title">
      <div className="home-hero__stage">
        <HeroBackgroundSlideshow />
        <div className="home-hero__content">
          <h1 className="home-hero__title" id="home-title">
            {hero.title}
          </h1>
          <p className="home-hero__subtitle">{hero.subtitle}</p>
          <ul className="home-hero__languages" aria-label="زبان‌های آموزشی">
            {heroLanguages.map((language) => (
              <li key={language.label}>
                {language.image ? (
                  <Image
                    alt=""
                    aria-hidden="true"
                    height={24}
                    src={language.image}
                    width={24}
                  />
                ) : null}
                <span>{language.label}</span>
              </li>
            ))}
          </ul>
          <div className="home-hero__actions" aria-label="اقدام‌های اصلی">
            <Link
              className="ui-button ui-button--primary home-hero__cta home-hero__cta--primary"
              href={publicRoutes.placementTest.href}
            >
              شروع تعیین سطح
            </Link>
            <Link
              className="ui-button ui-button--outline home-hero__cta home-hero__cta--secondary"
              href={publicRoutes.courses.href}
            >
              مشاهده دوره‌ها
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
