export type PlacementCourseCandidate = {
  id: string;
  placementScoreMin: number | null;
  placementScoreMax: number | null;
};

export type PlacementCourseMatch<T extends PlacementCourseCandidate> =
  | { kind: "matched"; course: T }
  | { kind: "none" }
  | { kind: "multiple"; courses: T[] };

export function matchPlacementCourse<T extends PlacementCourseCandidate>(
  courses: readonly T[],
  score: number,
): PlacementCourseMatch<T> {
  const matches = courses.filter(
    (course) =>
      course.placementScoreMin !== null &&
      course.placementScoreMax !== null &&
      score >= course.placementScoreMin &&
      score <= course.placementScoreMax,
  );
  if (matches.length === 0) return { kind: "none" };
  if (matches.length > 1) return { kind: "multiple", courses: matches };
  return { kind: "matched", course: matches[0]! };
}

export function validatePlacementCourseRanges(
  courses: readonly (PlacementCourseCandidate & { title: string })[],
  maximumScore: number,
) {
  const errors: string[] = [];
  for (const course of courses) {
    if (course.placementScoreMin === null || course.placementScoreMax === null)
      errors.push(`بازه امتیاز دوره «${course.title}» کامل نیست.`);
    else if (course.placementScoreMin > course.placementScoreMax)
      errors.push(`بازه امتیاز دوره «${course.title}» معتبر نیست.`);
    else if (
      course.placementScoreMin < 0 ||
      course.placementScoreMax > maximumScore
    )
      errors.push(
        `بازه امتیاز دوره «${course.title}» خارج از دامنه آزمون است.`,
      );
  }
  const complete = courses.filter(
    (
      course,
    ): course is typeof course & {
      placementScoreMin: number;
      placementScoreMax: number;
    } => course.placementScoreMin !== null && course.placementScoreMax !== null,
  );
  for (let left = 0; left < complete.length; left += 1) {
    for (let right = left + 1; right < complete.length; right += 1) {
      const a = complete[left]!;
      const b = complete[right]!;
      if (
        a.placementScoreMin <= b.placementScoreMax &&
        b.placementScoreMin <= a.placementScoreMax
      )
        errors.push(
          `بازه‌های دوره «${a.title}» و «${b.title}» هم‌پوشانی دارند.`,
        );
    }
  }
  return [...new Set(errors)];
}
