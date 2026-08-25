import { notFound } from "next/navigation";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  getCourseEditorOptions,
  getCourseForEdit,
} from "@/features/catalog/infrastructure/queries";
import { CourseEditor } from "@/features/catalog/presentation/course-editor";
export default async function EditCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const context = await requireAdminRoutePermission("courses.edit");
  const { courseId } = await params;
  const { saved } = await searchParams;
  const [course, options] = await Promise.all([
    getCourseForEdit(courseId),
    getCourseEditorOptions(courseId),
  ]);
  if (!course) notFound();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">{course.status}</p>
          <h1>ویرایش {course.title}</h1>
          <p>انتشار تنها پس از تکمیل اطلاعات عمومی انجام می‌شود.</p>
        </div>
      </header>
      <CourseEditor
        course={course}
        options={options}
        canPublish={context.permissions.has("courses.publish")}
        initialMessage={
          saved === "published"
            ? "دوره با موفقیت منتشر شد."
            : saved === "draft"
              ? "پیش‌نویس دوره ذخیره شد."
              : undefined
        }
      />
    </section>
  );
}
