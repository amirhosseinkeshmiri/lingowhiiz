import type { Course } from "@prisma/client";

import {
  legacyDescriptionDocument,
  parseCourseDescriptionDocument,
} from "../domain/course-rich-text";
import { CourseEditorClient } from "./course-editor-client";

type Options = Awaited<
  ReturnType<typeof import("../infrastructure/queries").getCourseEditorOptions>
>;

export function CourseEditor({
  course,
  options,
  canPublish,
  initialMessage,
}: {
  course?: Course;
  options: Options;
  canPublish: boolean;
  initialMessage?: string | undefined;
}) {
  let descriptionDocument = legacyDescriptionDocument(course?.fullDescription);
  if (course?.descriptionDocument) {
    try {
      descriptionDocument = parseCourseDescriptionDocument(
        course.descriptionDocument,
      );
    } catch {
      /* Show legacy content until historic invalid JSON is corrected. */
    }
  }
  return (
    <CourseEditorClient
      canPublish={canPublish}
      {...(initialMessage ? { initialMessage } : {})}
      options={options}
      {...(course
        ? {
            course: {
              id: course.id,
              updatedAt: course.updatedAt.toISOString(),
              status: course.status,
              title: course.title,
              coverMediaId: course.coverMediaId ?? "",
              descriptionDocument,
              placementScoreMin: course.placementScoreMin?.toString() ?? "",
              placementScoreMax: course.placementScoreMax?.toString() ?? "",
              priceRial: course.priceRial?.toString() ?? "",
            },
          }
        : {})}
    />
  );
}
