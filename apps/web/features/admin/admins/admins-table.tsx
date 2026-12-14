"use client";

import { DataTable, type Column } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/admin/format";
import type { AdminUser } from "@/lib/admin/types";

export function AdminsTable({
  admins,
  currentAdminId,
  loading,
  error,
  onRetry,
  onRemove,
}: {
  admins: AdminUser[];
  currentAdminId: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onRemove: (admin: AdminUser) => void;
}) {
  const columns: Column<AdminUser>[] = [
    {
      key: "name",
      header: "Name",
      cell: (admin) => (
        <div>
          <p className="font-medium">
            {admin.fullName}
            {admin.id === currentAdminId && <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>}
          </p>
          <p className="text-xs text-muted-foreground">{admin.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      cell: (admin) => (admin.isRootAdmin ? <Badge>Root admin</Badge> : <Badge variant="outline">Admin</Badge>),
    },
    {
      key: "status",
      header: "Status",
      cell: (admin) =>
        admin.deactivatedAt ? (
          <span className="text-destructive">Deactivated {formatDate(admin.deactivatedAt)}</span>
        ) : (
          "Active"
        ),
    },
    {
      key: "invitedBy",
      header: "Invited by",
      cell: (admin) => (admin.invitedBy ? admin.invitedBy.fullName || admin.invitedBy.email : "—"),
    },
    { key: "createdAt", header: "Added", cell: (admin) => formatDate(admin.createdAt) },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (admin) =>
        // The first (root) admin can't be removed, and nobody removes themselves.
        admin.isRootAdmin || admin.id === currentAdminId || admin.deactivatedAt ? null : (
          <Button variant="destructive" size="sm" onClick={() => onRemove(admin)}>
            Remove
          </Button>
        ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={admins}
      rowKey={(admin) => admin.id}
      loading={loading}
      error={error}
      onRetry={onRetry}
      emptyMessage="No admins found."
    />
  );
}
