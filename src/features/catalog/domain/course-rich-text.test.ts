import { describe, expect, it } from "vitest";
import { parseCourseDescriptionDocument } from "./course-rich-text";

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
