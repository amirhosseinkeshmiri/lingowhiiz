import { describe, expect, it } from "vitest";
import {
  courseHeroIntro,
  parseCourseDescriptionDocument,
} from "./course-rich-text";

describe("course description document", () => {
  it("accepts only the controlled block schema", () => {
    expect(
      parseCourseDescriptionDocument(
        JSON.stringify({
          version: 1,
          blocks: [
            {
              id: "one",
              type: "paragraph",
              text: "متن",
              bold: true,
              size: "large",
            },
          ],
        }),
      ).blocks,
    ).toHaveLength(1);
    expect(() =>
      parseCourseDescriptionDocument({
        version: 1,
        blocks: [
          {
            id: "x",
            type: "html",
            text: "<script>alert(1)</script>",
            bold: false,
            size: "normal",
          },
        ],
      }),
    ).toThrow();
  });

  it("prefers a clean short description over the rich-text document", () => {
    const document = parseCourseDescriptionDocument({
      version: 1,
      blocks: [
        {
          id: "rich-intro",
          type: "paragraph",
          text: "متن کامل توضیحات دوره",
          bold: false,
          size: "normal",
        },
      ],
    });

    expect(
      courseHeroIntro("<strong> معرفی کوتاه واقعی دوره </strong>", document),
    ).toBe("معرفی کوتاه واقعی دوره");
  });

  it("uses complete sentences from only the first meaningful paragraph", () => {
    const firstSentence =
      "این جمله نخست، معرفی واقعی و کاملی از مسیر آموزشی دوره ارائه می‌کند.";
    const secondSentence =
      "این جمله دوم نیز بخش کوتاهی از همان معرفی است و مفهومش را کامل می‌کند.";
    const document = parseCourseDescriptionDocument({
      version: 1,
      blocks: [
        {
          id: "heading",
          type: "heading",
          text: "عنوان توضیحات",
          bold: true,
          size: "large",
        },
        {
          id: "first-paragraph",
          type: "paragraph",
          text: `${firstSentence} ${secondSentence} ${"ادامه طولانی توضیحات ".repeat(14)}؟`,
          bold: false,
          size: "normal",
        },
        {
          id: "second-paragraph",
          type: "paragraph",
          text: "این پاراگراف نباید به معرفی قهرمان اضافه شود.",
          bold: false,
          size: "normal",
        },
      ],
    });

    expect(courseHeroIntro(null, document)).toBe(
      `${firstSentence} ${secondSentence}`,
    );
  });
});
