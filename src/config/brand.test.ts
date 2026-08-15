import { describe, expect, it } from "vitest";

import { en } from "../i18n/en/common";
import { fa } from "../i18n/fa/common";

import { officialBrand } from "./brand";
import { announcement, publicSite } from "./public-site";

describe("official brand configuration", () => {
  it("centralizes the confirmed names and slogan", () => {
    expect(officialBrand).toMatchObject({
      englishName: "Lingowhiiz",
      persianName: "لینگوویز",
      logoPath: "/logo.png",
      slogan: "Beyond Borders, Beyond Languages",
    });
    expect(publicSite.brandName).toBe(officialBrand.persianName);
    expect(announcement.text).toContain(officialBrand.persianName);
  });

  it("uses official branding in default locale metadata", () => {
    expect(en.metadata.title).toBe("Lingowhiiz");
    expect(en.metadata.description).toContain("Lingowhiiz");
    expect(fa.metadata.title).toBe("Lingowhiiz | لینگوویز");
    expect(fa.metadata.description).toContain("لینگوویز");
  });

  it("contains no obsolete visible spellings", () => {
    const visibleConfiguration = JSON.stringify({
      officialBrand,
      en,
      fa,
      announcement,
      publicSite,
    });
    expect(visibleConfiguration).not.toMatch(/Lingowhiz|Lingowiz|لینگوهویز/);
  });
});
