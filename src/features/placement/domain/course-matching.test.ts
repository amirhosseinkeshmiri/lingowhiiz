import { describe, expect, it } from "vitest";

import {
  matchPlacementCourse,
  validatePlacementCourseRanges,
} from "./course-matching";

const courses = [
  { id: "a", title: "مقدماتی", placementScoreMin: 1, placementScoreMax: 20 },
  { id: "b", title: "میانی", placementScoreMin: 21, placementScoreMax: 40 },
];

describe("placement course matching", () => {
  it("uses inclusive boundaries deterministically", () => {
    expect(matchPlacementCourse(courses, 1)).toMatchObject({
      kind: "matched",
      course: { id: "a" },
    });
    expect(matchPlacementCourse(courses, 20)).toMatchObject({
      kind: "matched",
      course: { id: "a" },
    });
    expect(matchPlacementCourse(courses, 21)).toMatchObject({
      kind: "matched",
      course: { id: "b" },
    });
    expect(matchPlacementCourse(courses, 40)).toMatchObject({
      kind: "matched",
      course: { id: "b" },
    });
  });

  it("returns none for a gap and multiple for overlap", () => {
    expect(matchPlacementCourse(courses, 0)).toEqual({ kind: "none" });
    expect(
      matchPlacementCourse(
        [
          ...courses,
          {
            id: "c",
            title: "هم‌پوشان",
            placementScoreMin: 20,
            placementScoreMax: 30,
          },
        ],
        20,
      ),
    ).toMatchObject({ kind: "multiple" });
  });

  it("reports incomplete, out-of-domain and overlapping definitions", () => {
    expect(
      validatePlacementCourseRanges(
        [
          ...courses,
          {
            id: "c",
            title: "ناقص",
            placementScoreMin: null,
            placementScoreMax: null,
          },
          {
            id: "d",
            title: "بیرون",
            placementScoreMin: 40,
            placementScoreMax: 60,
          },
        ],
        50,
      ),
    ).toHaveLength(3);
  });
});
