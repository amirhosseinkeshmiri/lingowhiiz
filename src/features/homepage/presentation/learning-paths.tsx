import Link from "next/link";

import { publicRoutes } from "@/config/public-site";

import { courseCategories } from "../content/homepage-content";
import { SectionHeading } from "./section-heading";

type PublishedCategory = {
  title: string;
  slug: string;
};

export function LearningPaths({
  categories,
}: {
  categories: readonly PublishedCategory[];
}) {
  return (
    <section
      className="home-section home-learning-paths"
      id="learning-paths"
      aria-labelledby="learning-paths-title"
    >
      <div className="ui-container">
        <div className="home-section-heading-row">
          <SectionHeading
            id="learning-paths-title"
            eyebrow="انتخاب بر اساس هدف"
            title="مسیرهای یادگیری محبوب"
            description="مسیر مناسب را بر اساس هدف و شیوهٔ یادگیری خود پیدا کنید."
          />
          <Link className="home-text-link" href={publicRoutes.courses.href}>
            همهٔ دوره‌ها <span aria-hidden="true">←</span>
          </Link>
        </div>
        <div className="home-learning-paths__rail">
          {categories.length
            ? categories.map((category, index) => (
                <article className="home-path-card" key={category.slug}>
                  <span className="home-path-card__number" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className="home-path-card__tag">دستهٔ منتشرشده</p>
                  <h3>{category.title}</h3>
                  <p>دوره‌های فعال این مسیر را در فهرست دوره‌ها بررسی کنید.</p>
                  <Link
                    href={{
                      pathname: publicRoutes.courses.href,
                      query: { category: category.slug },
                    }}
                  >
                    مشاهدهٔ مسیر <span aria-hidden="true">←</span>
                  </Link>
                </article>
              ))
            : courseCategories.map((item) => (
                <article className="home-path-card" key={item.id}>
                  <span className="home-path-card__number" aria-hidden="true">
                    {item.symbol}
                  </span>
                  <p className="home-path-card__tag">پیشنهاد برای شروع</p>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  {item.link ? (
                    <Link href={item.link.href}>
                      {item.link.label} <span aria-hidden="true">←</span>
                    </Link>
                  ) : null}
                </article>
              ))}
        </div>
      </div>
    </section>
  );
}
