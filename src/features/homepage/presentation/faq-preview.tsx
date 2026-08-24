import Link from "next/link";

import { faqPreview } from "../content/homepage-content";
import { SectionHeading } from "./section-heading";

type PublishedFaq = {
  id: string;
  question: string;
  answer: string;
};

export function FaqPreview({ items }: { items: readonly PublishedFaq[] }) {
  return (
    <section className="home-section home-faq" aria-labelledby="faq-title">
      <div className="ui-container">
        <SectionHeading
          id="faq-title"
          eyebrow={faqPreview.eyebrow}
          title={faqPreview.title}
          description={faqPreview.description}
        />
        <div className="home-faq__layout">
          <div className="home-faq__list">
            {items.length ? (
              items.map((item) => (
                <details key={item.id}>
                  <summary>
                    <span>{item.question}</span>
                    <span className="home-faq__icon" aria-hidden="true" />
                  </summary>
                  <div>
                    <p>{item.answer}</p>
                  </div>
                </details>
              ))
            ) : (
              <div className="home-faq__empty">
                <h3>پاسخ‌های رسمی در حال تکمیل‌اند</h3>
                <p>
                  تا زمان انتشار پرسش‌های تأییدشده، می‌توانید از مسیر ارتباط با
                  ما راهنمایی بگیرید.
                </p>
              </div>
            )}
            <Link
              className="home-text-link"
              href={faqPreview.allQuestions.href}
            >
              {faqPreview.allQuestions.label}
              <span aria-hidden="true"> ←</span>
            </Link>
          </div>
          <aside className="home-support-card" aria-labelledby="support-title">
            <span className="home-support-card__mark" aria-hidden="true">
              ؟
            </span>
            <h3 id="support-title">{faqPreview.support.title}</h3>
            <p>{faqPreview.support.description}</p>
            <Link
              className="ui-button ui-button--primary ui-button--large"
              href={faqPreview.support.link.href}
            >
              {faqPreview.support.link.label}
            </Link>
          </aside>
        </div>
      </div>
    </section>
  );
}
