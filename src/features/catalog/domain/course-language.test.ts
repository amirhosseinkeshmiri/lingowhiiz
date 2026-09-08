import { describe, expect, it } from "vitest";

import {
  courseLanguageImages,
  courseLanguageImagePaths,
  courseLanguageInputSchema,
} from "./course-language";

const validInput = {
  id: "",
  title: "انگلیسی",
  slug: "english",
  imagePath: "/images/langs/english.svg.webp",
  imageSource: "SYSTEM",
  imageMediaAssetId: "",
  status: "ACTIVE",
  sortOrder: "۱۰",
};

describe("course language validation", () => {
  it("allows the legacy flags and broad bundled catalog", () => {
    expect(courseLanguageImages).toHaveLength(61);
    expect(courseLanguageImagePaths).toEqual(
      expect.arrayContaining([
        "/images/langs/english.svg.webp",
        "/images/langs/deutch.svg.webp",
        "/images/langs/chinese.svg.webp",
        "/images/langs/italy.svg.webp",
        "/images/langs/spanish.svg.webp",
        "/images/langs/japanese.svg.webp",
        "/images/langs/russian.svg.webp",
        "/images/langs/french.svg.webp",
        "/images/langs/flag-tr.svg.webp",
        "/images/langs/flag-kr.svg.webp",
      ]),
    );
    for (const imagePath of courseLanguageImagePaths) {
      expect(
        courseLanguageInputSchema.safeParse({ ...validInput, imagePath })
          .success,
      ).toBe(true);
    }
  });

  it("rejects arbitrary, traversal, filesystem, and remote image paths", () => {
    for (const imagePath of [
      "/images/langs/unlisted.webp",
      "/images/langs/../secret.webp",
      "/etc/passwd",
      "https://example.com/flag.webp",
      "javascript:alert(1)",
    ]) {
      expect(
        courseLanguageInputSchema.safeParse({ ...validInput, imagePath })
          .success,
      ).toBe(false);
    }
  });

  it("requires a stable slug and normalizes localized sort digits", () => {
    expect(courseLanguageInputSchema.parse(validInput)).toMatchObject({
      slug: "english",
      sortOrder: 10,
      status: "ACTIVE",
    });
    expect(
      courseLanguageInputSchema.parse({ ...validInput, status: "INACTIVE" }),
    ).toMatchObject({ status: "INACTIVE" });
    expect(
      courseLanguageInputSchema.safeParse({
        ...validInput,
        slug: "English language",
      }).success,
    ).toBe(false);
  });
});
