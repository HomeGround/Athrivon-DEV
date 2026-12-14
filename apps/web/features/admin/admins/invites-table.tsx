"use client";

import { DataTable, type Column } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/admin/format";
import type { AdminInvite } from "@/lib/admin/types";
import { ExpiryLabel } from "./expiry-label";

function StatusCell({ invite }: { invite: AdminInvite }) {
  if (invite.status === "ACCEPTED") return <Badge variant="secondary">Accepted</Badge>;
  if (invite.status === "REVOKED") return <Badge variant="outline">Revoked</Badge>;

  return (
    <div className="space-y-1">
      <Badge variant="outline">Pending</Badge>
      <p className="text-xs text-muted-foreground">
        <ExpiryLabel expiresAt={invite.expiresAt} expired={invite.expired} />
      </p>
    </div>
  );
}

export function InvitesTable({
  invites,
  loading,
  error,
  busyId,
  onRetry,
  onResend,
  onRevoke,
}: {
  invites: AdminInvite[];
  loading: boolean;
  error: string | null;
  /** Invite currently being resent/revoked (disables its buttons). */
  busyId: string | null;
  onRetry: () => void;
  onResend: (invite: AdminInvite) => void;
  onRevoke: (invite: AdminInvite) => void;
}) {
  const columns: Column<AdminInvite>[] = [
    { key: "email", header: "Email", cell: (invite) => <span className="font-medium">{invite.email}</span> },
    { key: "status", header: "Status", cell: (invite) => <StatusCell invite={invite} /> },
    {
      key: "lastSent",
      header: "Last sent",
      cell: (invite) => (
        <div>
          <p>{formatDateTime(invite.lastSentAt)}</p>
          <p className="text-xs text-muted-foreground">Sent {invite.sendCount}×</p>
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (invite) =>
        invite.status === "PENDING" ? (
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" disabled={busyId === invite.id} onClick={() => onResend(invite)}>
              Resend
            </Button>
            <Button variant="destructive" size="sm" disabled={busyId === invite.id} onClick={() => onRevoke(invite)}>
              Revoke
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={invites}
      rowKey={(invite) => invite.id}
      loading={loading}
      error={error}
      onRetry={onRetry}
      emptyMessage="No invites yet."
    />
  );
}
