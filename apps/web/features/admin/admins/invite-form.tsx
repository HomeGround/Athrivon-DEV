"use client";

import { Mail } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { Notice } from "@/components/admin/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminFetch, errorMessage } from "@/lib/admin/client";
import type { AdminInvite } from "@/lib/admin/types";

/** Invite a new admin by email. Calls `onInvited` with the created invite (check `emailSent`). */
export function InviteForm({ onInvited }: { onInvited: (invite: AdminInvite) => void }) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const invite = await adminFetch<AdminInvite>("/api/admin/invites", {
        method: "POST",
        body: { email: email.trim() },
      });
      setEmail("");
      onInvited(invite);
    } catch (caught) {
      // 409 = an account or a pending invite already exists — the API explains which.
      setError(errorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-1 space-y-2">
          <Label htmlFor="invite-email">Invite an admin by email</Label>
          <Input
            id="invite-email"
            type="email"
            placeholder="new.admin@athrivon.com"
            className="h-10"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        <Button type="submit" size="lg" className="h-10" disabled={submitting}>
          <Mail /> {submitting ? "Sending…" : "Send invite"}
        </Button>
      </div>
      {error && <Notice variant="error">{error}</Notice>}
    </form>
  );
}
