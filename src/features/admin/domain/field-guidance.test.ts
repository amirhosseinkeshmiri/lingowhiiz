import { describe, expect, it } from "vitest";

import {
  courseFieldGuidance,
  guidanceText,
  mediaFieldGuidance,
  placementQuestionFieldGuidance,
  placementTestFieldGuidance,
} from "./field-guidance";

describe("admin field guidance", () => {
  it("covers authoritative Course fields", () => {
    expect(Object.keys(courseFieldGuidance)).toEqual(
      expect.arrayContaining([
        "title",
        "slug",
        "categoryId",
        "modes",
        "pricingType",
        "schedules",
        "coverMediaId",
        "seoDescription",
      ]),
    );
    expect(guidanceText(courseFieldGuidance.slug)).toContain(
      "english-conversation-b1",
    );
  });

  it("documents Placement publication and four-option rules", () => {
    expect(guidanceText(placementTestFieldGuidance.levelRules)).toContain(
      "بدون فاصله یا هم‌پوشانی",
    );
    expect(guidanceText(placementQuestionFieldGuidance.options)).toContain(
      "دقیقاً چهار گزینه",
    );
  });

  it("keeps media safety guidance visible", () => {
    expect(guidanceText(mediaFieldGuidance.file)).toContain("۸۰۰۰");
    expect(guidanceText(mediaFieldGuidance.isDecorative)).toContain(
      "متن جایگزین",
    );
  });
});
