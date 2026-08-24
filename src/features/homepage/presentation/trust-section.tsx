import { trustCommitments } from "../content/homepage-content";
import { SectionHeading } from "./section-heading";

type PublishedTestimonial = {
  id: string;
  quote: string;
  displayName: string | null;
  context: string | null;
};

export function TrustSection({
  testimonials,
}: {
  testimonials: readonly PublishedTestimonial[];
}) {
  const featured = testimonials.at(0);
  return (
    <section className="home-section home-trust" aria-labelledby="trust-title">
      <div className="ui-container">
        <SectionHeading
          id="trust-title"
          eyebrow="اعتماد در طول مسیر"
          title="تجربه‌ای روشن، همراه و قابل اتکا"
          description="به‌جای وعده‌های بزرگ، روی کیفیت تجربه و انتخاب آگاهانه تمرکز می‌کنیم."
        />
        <div
          className={`home-trust__layout${featured ? "home-trust__layout--with-quote" : ""}`}
        >
          <div className="home-trust__commitments">
            {trustCommitments.map((item, index) => (
              <article key={item.title}>
                <span aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
          {featured ? (
            <figure className="home-testimonial">
              <span className="home-testimonial__mark" aria-hidden="true">
                ”
              </span>
              <blockquote>
                <p>{featured.quote}</p>
              </blockquote>
              {featured.displayName || featured.context ? (
                <figcaption>
                  {[featured.displayName, featured.context]
                    .filter(Boolean)
                    .join("، ")}
                </figcaption>
              ) : null}
            </figure>
          ) : null}
        </div>
      </div>
    </section>
  );
}
