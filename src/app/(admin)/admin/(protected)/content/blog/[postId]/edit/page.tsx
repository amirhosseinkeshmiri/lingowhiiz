import { notFound } from "next/navigation";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getBlogPostForEdit } from "@/features/content/infrastructure/queries";
import { BlogPostEditor } from "@/features/content/presentation/editors";

export default async function EditBlogPostPage({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  await requireAdminRoutePermission("content.edit");
  const { postId } = await params;
  const post = await getBlogPostForEdit(postId);
  if (!post) notFound();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ویرایش مقاله</p>
          <h1>{post.title}</h1>
          <p>
            تغییر وضعیت انتشار بلافاصله کش عمومی مرتبط را بازاعتبارسنجی می‌کند.
          </p>
        </div>
      </header>
      <BlogPostEditor post={post} />
    </section>
  );
}
