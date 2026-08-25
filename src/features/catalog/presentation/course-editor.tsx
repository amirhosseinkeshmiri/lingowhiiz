import type { Prisma } from "@prisma/client";

import { formatDateOnly } from "../domain/validation";
import { CourseEditorClient } from "./course-editor-client";

type CourseRecord = Prisma.CourseGetPayload<{
  include: {
    modes: true;
    books: true;
    prerequisites: true;
    outcomes: true;
    syllabusItems: true;
    instructors: true;
    schedules: true;
    galleryItems: true;
  };
}>;
type Options = Awaited<
  ReturnType<typeof import("../infrastructure/queries").getCourseEditorOptions>
>;

function time(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function CourseEditor({
  course,
  options,
  canPublish,
  initialMessage,
}: {
  course?: CourseRecord;
  options: Options;
  canPublish: boolean;
  initialMessage?: string | undefined;
}) {
  return (
    <CourseEditorClient
      canPublish={canPublish}
      initialMessage={initialMessage}
      options={options}
      course={
        course
          ? {
              id: course.id,
              updatedAt: course.updatedAt.toISOString(),
              status: course.status,
              title: course.title,
              slug: course.slug,
              categoryId: course.categoryId,
              shortDescription: course.shortDescription ?? "",
              fullDescription: course.fullDescription ?? "",
              goal: course.goal ?? "",
              audience: course.audience ?? "",
              suitableAgeText: course.suitableAgeText ?? "",
              language: course.language ?? "",
              level: course.level ?? "",
              durationText: course.durationText ?? "",
              sessionCount: course.sessionCount?.toString() ?? "",
              capacity: course.capacity?.toString() ?? "",
              pricingType: course.pricingType,
              priceMinor: course.priceMinor?.toString() ?? "",
              discountPriceMinor: course.discountPriceMinor?.toString() ?? "",
              currency: course.currency ?? "IRR",
              registrationStatus: course.registrationStatus,
              registrationInstructions: course.registrationInstructions ?? "",
              seoTitle: course.seoTitle ?? "",
              seoDescription: course.seoDescription ?? "",
              featured: course.featured,
              modes: course.modes.map(({ mode }) => mode),
              books: course.books.map(({ title }) => title).join("\n"),
              prerequisites: course.prerequisites
                .map(({ text }) => text)
                .join("\n"),
              outcomes: course.outcomes.map(({ text }) => text).join("\n"),
              syllabus: course.syllabusItems
                .map(({ title }) => title)
                .join("\n"),
              instructorIds: course.instructors.map(
                ({ instructorId }) => instructorId,
              ),
              coverMediaId: course.coverMediaId ?? "",
              galleryMediaIds: course.galleryItems.map(
                ({ mediaId }) => mediaId,
              ),
              schedules: course.schedules.map((schedule) => ({
                key: schedule.id,
                startDate: formatDateOnly(schedule.startDate),
                endDate: schedule.endDate
                  ? formatDateOnly(schedule.endDate)
                  : "",
                dayOfWeek: schedule.dayOfWeek.toString(),
                startTime: time(schedule.startMinutes),
                endTime: time(schedule.endMinutes),
                branchId: schedule.branchId ?? "",
              })),
            }
          : undefined
      }
    />
  );
}
