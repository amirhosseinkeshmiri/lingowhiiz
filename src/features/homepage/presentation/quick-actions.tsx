import Link from "next/link";

import { quickActions } from "../content/homepage-content";

export function QuickActions() {
  return (
    <section
      className="home-quick-actions"
      id="quick-actions"
      aria-labelledby="quick-actions-title"
    >
      <div className="ui-container">
        <h2 id="quick-actions-title" className="sr-only">
          شروع سریع
        </h2>
        <div className="home-quick-actions__grid">
          {quickActions.map((item) => (
            <article className="home-quick-card" key={item.id}>
              <span className="home-quick-card__symbol" aria-hidden="true">
                {item.symbol}
              </span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                {item.link ? (
                  <Link href={item.link.href}>
                    {item.link.label}
                    <span aria-hidden="true"> ←</span>
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
