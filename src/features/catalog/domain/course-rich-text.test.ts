import { describe, expect, it } from "vitest";
import {
  courseCardSummary,
  courseDescriptionPlainText,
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
});

describe("course card summary", () => {
  const document = {
    version: 1,
    blocks: [
      {
        id: "heading",
        type: "heading",
        text: "عنوان بخش",
        bold: true,
        size: "large",
      },
      {
        id: "paragraph",
        type: "paragraph",
        text: "این دوره متن ساختاریافته و خوانا دارد.",
        bold: false,
        size: "normal",
      },
      {
        id: "list",
        type: "bulletList",
        items: ["تمرین نخست", "تمرین دوم"],
        bold: false,
        size: "normal",
      },
    ],
  };

  it("extracts only readable text from a rich description", () => {
    const summary = courseCardSummary({ descriptionDocument: document });

    expect(summary).toBe(
      "عنوان بخش این دوره متن ساختاریافته و خوانا دارد. تمرین نخست تمرین دوم",
    );
    expect(summary).not.toContain("blocks");
    expect(summary).not.toContain("{");
  });

  it("keeps short content and truncates long content at a word boundary", () => {
    expect(courseCardSummary({ shortDescription: "توضیح کوتاه و خوانا" })).toBe(
      "توضیح کوتاه و خوانا",
    );
    expect(
      courseCardSummary({
        shortDescription: "یک دو سه چهار پنج شش",
        maxLength: 13,
      }),
    ).toBe("یک دو سه چهار…");
  });

  it("uses safe legacy fallback text and strips HTML", () => {
    expect(
      courseCardSummary({
        descriptionDocument: "{not-json}",
        fullDescription: "<p>توضیح قدیمی و امن</p>",
      }),
    ).toBe("توضیح قدیمی و امن");
    expect(courseDescriptionPlainText("{not-json}")).toBe("");
  });

  it("never exposes JSON-shaped editor data as fallback copy", () => {
    expect(
      courseCardSummary({
        shortDescription: '{"blocks":[{"type":"paragraph"}]}',
        fullDescription: "جایگزین خوانای دوره",
      }),
    ).toBe("جایگزین خوانای دوره");
  });
});
