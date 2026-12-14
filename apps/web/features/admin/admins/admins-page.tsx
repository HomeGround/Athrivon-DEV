"use client";

import { useCallback, useEffect, useState } from "react";
import { Notice } from "@/components/admin/notice";
import { PageHeader } from "@/components/admin/page-header";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { adminFetch, errorMessage } from "@/lib/admin/client";
import type { AdminInvite, AdminUser } from "@/lib/admin/types";
import { useAdmin } from "../admin-context";
import { AdminsTable } from "./admins-table";
import { InviteForm } from "./invite-form";
import { InvitesTable } from "./invites-table";

type Pending = { kind: "remove-admin"; admin: AdminUser } | { kind: "revoke-invite"; invite: AdminInvite };

export function AdminsPage() {
  const me = useAdmin();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [invites, setInvites] = useState<AdminInvite[]>([]);
  const [adminsState, setAdminsState] = useState<{ loading: boolean; error: string | null }>({
    loading: true,
    error: null,
  });
  const [invitesState, setInvitesState] = useState<{ loading: boolean; error: string | null }>({
    loading: true,
    error: null,
  });
  const [actionError, setActionError] = useState<string | null>(null);
  const [emailWarning, setEmailWarning] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [confirming, setConfirming] = useState(false);

  const loadAdmins = useCallback(async () => {
    setAdminsState({ loading: true, error: null });
    try {
      setAdmins(await adminFetch<AdminUser[]>("/api/admin/admins"));
      setAdminsState({ loading: false, error: null });
    } catch (caught) {
      setAdminsState({ loading: false, error: errorMessage(caught) });
    }
  }, []);

  const loadInvites = useCallback(async () => {
    setInvitesState({ loading: true, error: null });
    try {
      setInvites(await adminFetch<AdminInvite[]>("/api/admin/invites"));
      setInvitesState({ loading: false, error: null });
    } catch (caught) {
      setInvitesState({ loading: false, error: errorMessage(caught) });
    }
  }, []);

  useEffect(() => {
    // Initial data load; the loaders set state only after awaiting the API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAdmins();
    void loadInvites();
  }, [loadAdmins, loadInvites]);

  function reportInviteResult(invite: AdminInvite, verb: "sent" | "resent") {
    setActionError(null);
    if (invite.emailSent === false) {
      setSuccess(null);
      setEmailWarning(
        `The invite for ${invite.email} was created, but the email could not be sent. Use Resend to try again.`
      );
    } else {
      setEmailWarning(null);
      setSuccess(`Invite ${verb} to ${invite.email}.`);
    }
  }

  async function handleResend(invite: AdminInvite) {
    setBusyInviteId(invite.id);
    setActionError(null);
    try {
      const updated = await adminFetch<AdminInvite>(`/api/admin/invites/${encodeURIComponent(invite.id)}/resend`, {
        method: "POST",
      });
      reportInviteResult({ ...invite, ...updated, email: updated?.email ?? invite.email }, "resent");
      await loadInvites();
    } catch (caught) {
      setSuccess(null);
      setActionError(errorMessage(caught));
    } finally {
      setBusyInviteId(null);
    }
  }

  async function handleConfirm() {
    if (!pending) return;
    setConfirming(true);
    setActionError(null);

    try {
      if (pending.kind === "remove-admin") {
        await adminFetch(`/api/admin/admins/${encodeURIComponent(pending.admin.id)}`, { method: "DELETE" });
        setSuccess(`${pending.admin.email} was removed.`);
        await loadAdmins();
      } else {
        await adminFetch(`/api/admin/invites/${encodeURIComponent(pending.invite.id)}`, { method: "DELETE" });
        setSuccess(`The invite for ${pending.invite.email} was revoked.`);
        await loadInvites();
      }
      setEmailWarning(null);
    } catch (caught) {
      setSuccess(null);
      setActionError(errorMessage(caught));
    } finally {
      setConfirming(false);
      setPending(null);
    }
  }

  return (
    <>
      <PageHeader title="Admins" description="Who can sign in to this admin site, and who has been invited." />

      <div className="space-y-4">
        {actionError && <Notice variant="error">{actionError}</Notice>}
        {emailWarning && <Notice variant="warning">{emailWarning}</Notice>}
        {success && <Notice variant="info">{success}</Notice>}
      </div>

      <section className="mt-2 mb-10">
        <InviteForm
          onInvited={(invite) => {
            reportInviteResult(invite, "sent");
            void loadInvites();
          }}
        />
      </section>

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-semibold">Invites</h2>
        <InvitesTable
          invites={invites}
          loading={invitesState.loading}
          error={invitesState.error}
          busyId={busyInviteId}
          onRetry={() => void loadInvites()}
          onResend={(invite) => void handleResend(invite)}
          onRevoke={(invite) => setPending({ kind: "revoke-invite", invite })}
        />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Admins</h2>
        <AdminsTable
          admins={admins}
          currentAdminId={me.id}
          loading={adminsState.loading}
          error={adminsState.error}
          onRetry={() => void loadAdmins()}
          onRemove={(admin) => setPending({ kind: "remove-admin", admin })}
        />
      </section>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open && !confirming) setPending(null);
        }}
        title={pending?.kind === "remove-admin" ? "Remove admin?" : "Revoke invite?"}
        description={
          pending?.kind === "remove-admin"
            ? `${pending.admin.email} will lose access to the admin site.`
            : pending
              ? `The invite link for ${pending.invite.email} will stop working.`
              : undefined
        }
        confirmLabel={pending?.kind === "remove-admin" ? "Remove" : "Revoke"}
        confirming={confirming}
        onConfirm={() => void handleConfirm()}
      />
    </>
  );
}
