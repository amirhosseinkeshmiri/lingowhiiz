import Link from "next/link";

import { publicRoutes } from "@/config/public-site";

import { SectionHeading } from "./section-heading";

export type PublishedLanguage = {
  name: string;
  courseCount: number;
};

export function LanguagesRail({
  languages,
}: {
  languages: readonly PublishedLanguage[];
}) {
  return (
    <section
      className="home-section home-languages"
      aria-labelledby="languages-title"
    >
      <div className="ui-container">
        <div className="home-section-heading-row">
          <SectionHeading
            id="languages-title"
            eyebrow="انتخاب زبان"
            title="زبان‌های ما"
            description="زبان‌هایی را ببینید که اکنون برای آن‌ها دورهٔ منتشرشده داریم."
          />
          <Link className="home-text-link" href={publicRoutes.courses.href}>
            همهٔ دوره‌ها <span aria-hidden="true">←</span>
          </Link>
        </div>
        {languages.length ? (
          <ul className="home-languages__rail" aria-label="زبان‌های آموزشی">
            {languages.map((language) => (
              <li key={language.name}>
                <Link
                  className="home-language-card"
                  href={{
                    pathname: publicRoutes.courses.href,
                    query: { q: language.name },
                  }}
                >
                  <span
                    className="home-language-card__symbol"
                    aria-hidden="true"
                  >
                    {Array.from(language.name)[0]}
                  </span>
                  <span>
                    <strong>{language.name}</strong>
                    <small>
                      {new Intl.NumberFormat("fa-IR").format(
                        language.courseCount,
                      )}{" "}
                      دورهٔ منتشرشده
                    </small>
                  </span>
                  <span
                    className="home-language-card__arrow"
                    aria-hidden="true"
                  >
                    ←
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="home-languages__empty">
            زبان‌ها هم‌زمان با انتشار نخستین دورهٔ فعال در این بخش نمایش داده
            می‌شوند.
          </p>
        )}
      </div>
    </section>
  );
}
