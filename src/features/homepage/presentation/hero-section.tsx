import { getImageProps } from "next/image";
import Link from "next/link";

import { hero } from "../content/homepage-content";
import { homepageAssets } from "../homepage-assets";

export function HeroSection() {
  const desktopSizes = "(min-width: 1280px) 1240px, 100vw";
  const mobileSizes = "calc(100vw - 32px)";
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
      <div className="ui-container">
        <div className="home-hero__stage">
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
          <div className="home-hero__content">
            <p className="home-eyebrow">{hero.eyebrow}</p>
            <h1 id="home-title">
              {hero.titleLead}
              <span>{hero.titleAccent}</span>
            </h1>
            <p className="home-hero__description">{hero.description}</p>
            <div className="home-actions">
              <Link
                className="ui-button ui-button--secondary ui-button--large"
                href={hero.primary.href}
              >
                {hero.primary.label}
                <span className="home-button-arrow" aria-hidden="true">
                  ←
                </span>
              </Link>
              <Link
                className="ui-button ui-button--outline ui-button--large home-button--surface"
                href={hero.secondary.href}
              >
                {hero.secondary.label}
              </Link>
            </div>
          </div>
          <ul className="home-hero__proof" aria-label="ویژگی‌های مسیر یادگیری">
            {hero.proofPoints.map((point) => (
              <li key={point}>
                <span aria-hidden="true">✓</span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
