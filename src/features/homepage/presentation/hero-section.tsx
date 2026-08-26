import { getImageProps } from "next/image";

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
          <div className="home-hero__content">
            <h1 id="home-title">{hero.title}</h1>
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
      </div>
    </section>
  );
}
