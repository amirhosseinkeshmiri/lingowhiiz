import Link from "next/link";

import { differentiators, whyLingowhiz } from "../content/homepage-content";

export function WhyLingowhiz() {
  return (
    <section className="home-section home-why" aria-labelledby="why-title">
      <div className="ui-container home-why__layout">
        <div className="home-why__intro">
          <p className="home-eyebrow home-eyebrow--light">
            {whyLingowhiz.eyebrow}
          </p>
          <h2 id="why-title">{whyLingowhiz.title}</h2>
          <p>{whyLingowhiz.description}</p>
          <Link
            className="home-text-link home-text-link--light"
            href={whyLingowhiz.link.href}
          >
            {whyLingowhiz.link.label}
            <span aria-hidden="true"> ←</span>
          </Link>
        </div>
        <div className="home-why__features">
          {differentiators.map((item, index) => (
            <article
              className={index === 0 ? "home-why-feature--primary" : undefined}
              key={item.id}
            >
              <span aria-hidden="true">{item.symbol}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
