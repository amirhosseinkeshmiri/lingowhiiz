import Image from "next/image";
import Link from "next/link";

import { placement } from "../content/homepage-content";
import { homepageAssets } from "../homepage-assets";

export function PlacementCta() {
  return (
    <section
      className="home-section home-placement"
      aria-labelledby="placement-title"
    >
      <div className="ui-container">
        <div className="home-placement__stage">
          <Image
            className="home-placement__image"
            src={homepageAssets.examBackground}
            alt=""
            fill
            sizes="(min-width: 1280px) 1240px, calc(100vw - 32px)"
          />
          <div className="home-placement__scrim" aria-hidden="true" />
          <div className="home-placement__content">
            <p className="home-eyebrow home-eyebrow--light">
              {placement.eyebrow}
            </p>
            <h2 id="placement-title">{placement.title}</h2>
            <p>{placement.description}</p>
            <ul>
              {placement.benefits.map((benefit) => (
                <li key={benefit}>
                  <span aria-hidden="true">✓</span>
                  {benefit}
                </li>
              ))}
            </ul>
            <Link
              className="ui-button ui-button--secondary ui-button--large"
              href={placement.link.href}
            >
              {placement.link.label}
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
