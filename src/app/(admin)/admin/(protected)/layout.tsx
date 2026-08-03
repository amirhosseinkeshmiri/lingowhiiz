import { filterAdminNavigation } from "@/features/authorization/application/navigation";
import { requireAdminPage } from "@/features/authorization/application/guards";
import { AdminShell } from "@/features/authorization/presentation/admin-shell";
export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await requireAdminPage("/admin");
  return (
    <AdminShell items={filterAdminNavigation(context.permissions)}>
      {children}
    </AdminShell>
  );
}
