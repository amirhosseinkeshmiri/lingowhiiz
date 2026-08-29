import { getImageProps } from "next/image";
import Link from "next/link";

import { publicRoutes } from "@/config/public-site";

import { hero } from "../content/homepage-content";
import { homepageAssets } from "../homepage-assets";

export function HeroSection() {
  const desktopSizes = "100vw";
  const mobileSizes = "100vw";
  const {
    props: { srcSet: desktopSrcSet },
  } = getImageProps({
    src: homepageAssets.heroDesktop,
    alt: "",
    sizes: desktopSizes,
  });
  const {
    props: { srcSet: mobileSrcSet, ...mobileImageProps },
  } = getImageProps({
    src: homepageAssets.heroMobile,
    alt: "",
    sizes: mobileSizes,
  });

  return (
    <section className="home-hero" aria-labelledby="home-title">
      <div className="home-hero__stage">
        <div className="home-hero__content">
          <h1 className="home-hero__title" id="home-title">
            {hero.title}
          </h1>
          <div className="home-hero__actions" aria-label="اقدام‌های اصلی">
            <Link
              className="ui-button ui-button--primary home-hero__cta home-hero__cta--primary"
              href={publicRoutes.placementTest.href}
            >
              تعیین سطح
            </Link>
            <Link
              className="ui-button ui-button--outline home-hero__cta home-hero__cta--secondary"
              href={publicRoutes.contact.href}
            >
              ارتباط با ما
            </Link>
          </div>
        </div>
        <div className="home-hero__art" aria-hidden="true">
          <picture className="home-hero__picture">
            <source
              media="(min-width: 720px)"
              sizes={desktopSizes}
              srcSet={desktopSrcSet}
            />
            <source
              media="(max-width: 719px)"
              sizes={mobileSizes}
              srcSet={mobileSrcSet}
            />
            <img
              {...mobileImageProps}
              alt=""
              className="home-hero__image"
              fetchPriority="high"
              loading="eager"
            />
          </picture>
        </div>
      </div>
    </section>
  );
}
