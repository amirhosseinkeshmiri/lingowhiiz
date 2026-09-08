import { describe, expect, it } from "vitest";

import { officialBrand } from "@/config/brand";

import {
  allowedHomepageRoutes,
  courseCategories,
  experiencePanels,
  faqPreview,
  finalActions,
  hero,
  homepageSections,
  quickActions,
} from "./homepage-content";

describe("homepage content", () => {
  it("uses unique stable sections and official brand content", () => {
    expect(new Set(homepageSections).size).toBe(homepageSections.length);
    expect(hero.title).toBe("سفر زبان تو از لینگوویز\nشروع می‌شود");
    expect(hero.subtitle).toBe(
      "با یک نقشه راه روشن، قدم‌به‌قدم تا تسلط واقعی بر زبان، همراهت هستیم.",
    );
    expect(officialBrand.englishName).toBe("Lingowhiiz");
    expect(officialBrand.persianName).toBe("لینگوویز");
    expect(homepageSections).toEqual([
      "hero",
      "languages",
      "learning-paths",
      "experience",
      "placement",
      "why",
      "trust",
      "faq",
      "final-cta",
    ]);
  });

  it("uses only implemented routes and no placeholders", () => {
    const links = [
      ...finalActions,
      faqPreview.allQuestions,
      faqPreview.support.link,
      ...courseCategories.flatMap((item) => (item.link ? [item.link] : [])),
      ...quickActions.flatMap((item) => (item.link ? [item.link] : [])),
      ...experiencePanels.map((panel) => panel.link),
    ];
    expect(links.every((link) => allowedHomepageRoutes.has(link.href))).toBe(
      true,
    );
    expect(links.every((link) => String(link.href) !== "#")).toBe(true);
  });

  it("contains no fabricated records or numerical claims", () => {
    const serialized = JSON.stringify({
      courseCategories,
      hero,
      quickActions,
    });
    expect(serialized).not.toMatch(
      /testimonial|rating|teacherName|articleTitle/i,
    );
    expect(serialized).not.toMatch(/(?:\+?500|95%|11 سال)/);
  });
});
