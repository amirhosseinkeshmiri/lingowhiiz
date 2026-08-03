import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getCourseEditorOptions } from "@/features/catalog/infrastructure/queries";
import { CourseEditor } from "@/features/catalog/presentation/course-editor";
export default async function NewCoursePage() {
  const context = await requireAdminRoutePermission("courses.create");
  const options = await getCourseEditorOptions();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">دوره جدید</p>
          <h1>ساخت پیش‌نویس دوره</h1>
          <p>اطلاعات ناقص تا زمان انتشار در سایت دیده نمی‌شود.</p>
        </div>
      </header>
      <CourseEditor
        options={options}
        canPublish={context.permissions.has("courses.publish")}
      />
    </section>
  );
}
