import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CourseDescription } from "./course-description";

describe("CourseDescription", () => {
  it("preserves rich structure and marks only descriptive body text", () => {
    render(
      <CourseDescription
        document={{
          version: 1,
          blocks: [
            {
              id: "heading",
              type: "heading",
              text: "سرفصل دوره",
              bold: true,
              size: "large",
            },
            {
              id: "paragraph",
              type: "paragraph",
              text: "متن کامل توضیحات دوره",
              bold: false,
              size: "normal",
            },
            {
              id: "list",
              type: "bulletList",
              items: ["مورد نخست", "مورد دوم"],
              bold: false,
              size: "normal",
            },
          ],
        }}
      />,
    );

    expect(screen.getByRole("heading", { name: "سرفصل دوره" })).not.toHaveClass(
      "course-rich-text__body",
    );
    expect(screen.getByText("متن کامل توضیحات دوره")).toHaveClass(
      "course-rich-text__body",
    );
    expect(screen.getByRole("list")).toHaveClass("course-rich-text__body");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});
