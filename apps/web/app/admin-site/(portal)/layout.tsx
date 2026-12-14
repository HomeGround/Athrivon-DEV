import { AdminGuard } from "@/features/admin/admin-guard";
import { AdminShell } from "@/features/admin/admin-shell";

export default function PortalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <AdminGuard>
      <AdminShell>{children}</AdminShell>
    </AdminGuard>
  );
}
