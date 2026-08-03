import { describe, expect, it } from "vitest";

import { officialBrand } from "@/config/brand";

import {
  allowedHomepageRoutes,
  courseCategories,
  finalActions,
  hero,
  homepageSections,
  learningFormats,
} from "./homepage-content";

describe("homepage content", () => {
  it("uses unique stable sections and official brand content", () => {
    expect(new Set(homepageSections).size).toBe(homepageSections.length);
    expect(hero.slogan).toBe("Beyond Borders, Beyond Languages");
    expect(officialBrand.englishName).toBe("Lingowhiiz");
    expect(officialBrand.persianName).toBe("لینگوویز");
  });

  it("uses only implemented routes and no placeholders", () => {
    const links = [
      hero.primary,
      hero.secondary,
      ...finalActions,
      ...courseCategories.flatMap((item) => (item.link ? [item.link] : [])),
      ...learningFormats.flatMap((item) => (item.link ? [item.link] : [])),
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
      learningFormats,
    });
    expect(serialized).not.toMatch(
      /testimonial|rating|teacherName|articleTitle/i,
    );
    expect(serialized).not.toMatch(/(?:\+?500|95%|11 سال)/);
  });
});
