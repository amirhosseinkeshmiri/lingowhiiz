import Image from "next/image";
import Link from "next/link";

import { experiencePanels } from "../content/homepage-content";
import { homepageAssets } from "../homepage-assets";
import { SectionHeading } from "./section-heading";

export function LearningExperience() {
  return (
    <section
      className="home-section home-experience"
      aria-labelledby="experience-title"
    >
      <div className="ui-container">
        <SectionHeading
          id="experience-title"
          eyebrow="دو راه، یک هدف"
          title="یادگیری را به تجربه‌ای شخصی تبدیل کنید"
          description="چه به یک برنامهٔ متناسب نیاز داشته باشید و چه بخواهید مسیرها را کشف کنید، نقطهٔ شروع روشن است."
          align="center"
        />
        <div className="home-experience__grid">
          {experiencePanels.map((panel) => {
            const isPersonal = panel.id === "personalized-learning";
            return (
              <article
                className={`home-experience-card home-experience-card--${isPersonal ? "girl" : "boy"}`}
                key={panel.id}
              >
                <div className="home-experience-card__media" aria-hidden="true">
                  <Image
                    src={
                      isPersonal
                        ? homepageAssets.girlReading
                        : homepageAssets.boyReading
                    }
                    alt=""
                    fill
                    sizes="(min-width: 768px) 50vw, calc(100vw - 32px)"
                  />
                </div>
                <div className="home-experience-card__content">
                  <p className="home-eyebrow">{panel.eyebrow}</p>
                  <h3>{panel.title}</h3>
                  <p>{panel.description}</p>
                  <Link className="home-text-link" href={panel.link.href}>
                    {panel.link.label}
                    <span aria-hidden="true"> ←</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
