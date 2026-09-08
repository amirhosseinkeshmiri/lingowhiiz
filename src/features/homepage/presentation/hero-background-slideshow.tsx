"use client";

import { useEffect, useState } from "react";
import { getImageProps } from "next/image";

import { homepageAssets } from "../homepage-assets";

export const HERO_SLIDE_INTERVAL_MS = 5_500;

export function HeroBackgroundSlideshow() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let interval: ReturnType<typeof setInterval> | undefined;

    const stop = () => {
      if (interval !== undefined) clearInterval(interval);
      interval = undefined;
    };
    const sync = () => {
      stop();
      if (!reducedMotion.matches && document.visibilityState === "visible")
        interval = setInterval(
          () =>
            setActiveIndex(
              (current) => (current + 1) % homepageAssets.heroSlides.length,
            ),
          HERO_SLIDE_INTERVAL_MS,
        );
    };

    sync();
    reducedMotion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop();
      reducedMotion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <div className="home-hero__art" aria-hidden="true">
      {homepageAssets.heroSlides.map((slide, index) => {
        const {
          props: { srcSet: desktopSrcSet },
        } = getImageProps({ src: slide.desktop, alt: "", sizes: "100vw" });
        const {
          props: { srcSet: mobileSrcSet, ...mobileImageProps },
        } = getImageProps({ src: slide.mobile, alt: "", sizes: "100vw" });
        return (
          <picture
            className={`home-hero__picture${activeIndex === index ? "home-hero__picture--active" : ""}`}
            data-active={activeIndex === index ? "true" : "false"}
            data-slide={index + 1}
            key={`hero-slide-${index + 1}`}
          >
            <source
              media="(min-width: 720px)"
              sizes="100vw"
              srcSet={desktopSrcSet}
            />
            <source
              media="(max-width: 719px)"
              sizes="100vw"
              srcSet={mobileSrcSet}
            />
            <img
              {...mobileImageProps}
              alt=""
              className="home-hero__image"
              fetchPriority={index === 0 ? "high" : "low"}
              loading={index === 0 ? "eager" : "lazy"}
            />
          </picture>
        );
      })}
    </div>
  );
}
