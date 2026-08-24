import Image from "next/image";
import Link from "next/link";

import { finalCta } from "../content/homepage-content";
import { homepageAssets } from "../homepage-assets";

export function FinalCta() {
  return (
    <section className="home-final" aria-labelledby="final-title">
      <div className="ui-container">
        <div className="home-final__stage">
          <Image
            src={homepageAssets.footBanner}
            alt=""
            fill
            sizes="(min-width: 1280px) 1240px, calc(100vw - 32px)"
          />
          <div className="home-final__content">
            <p className="home-eyebrow">{finalCta.eyebrow}</p>
            <h2 id="final-title">{finalCta.title}</h2>
            <p>{finalCta.description}</p>
            <Link
              className="ui-button ui-button--primary ui-button--large"
              href={finalCta.link.href}
            >
              {finalCta.link.label}
              <span className="home-button-arrow" aria-hidden="true">
                ←
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
