"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type SubmitEvent } from "react";
import { FormField } from "@/components/admin/form-field";
import { Notice } from "@/components/admin/notice";
import { Button } from "@/components/ui/button";
import { AdminApiError, adminPublicFetch, errorMessage } from "@/lib/admin/client";
import type { InvitePreview } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/client";
import { AuthCard } from "./auth-card";

const MIN_PASSWORD_LENGTH = 12;
const INVALID_INVITE_MESSAGE = "This invite link is invalid or has expired. Ask an admin to send it again.";

type AcceptedAccount = { email: string; fullName: string };

// The invite token is read from the URL but never logged, put in analytics,
// or echoed anywhere — it's only sent to the API in the request.
export function AcceptInviteForm() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [previewState, setPreviewState] = useState<"loading" | "ready" | "invalid" | "error">(
    token ? "loading" : "invalid"
  );
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    adminPublicFetch<InvitePreview>(`/api/admin/invites/preview?token=${encodeURIComponent(token)}`)
      .then((data) => {
        if (cancelled) return;
        setPreview(data);
        setPreviewState("ready");
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        // 400 = invalid, used, revoked or expired; anything else is a transient failure.
        setPreviewState(caught instanceof AdminApiError && caught.status === 400 ? "invalid" : "error");
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !preview) return;

    if (!fullName.trim()) return setError("Enter your full name.");
    if (password.length < MIN_PASSWORD_LENGTH) {
      return setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    if (password !== confirm) return setError("Passwords don't match.");

    setSubmitting(true);
    setError(null);

    let account: AcceptedAccount;
    try {
      account = await adminPublicFetch<AcceptedAccount>("/api/admin/invites/accept", {
        method: "POST",
        body: { token, fullName: fullName.trim(), password },
      });
    } catch (caught) {
      setSubmitting(false);
      // A 400 here may be a password-policy message from the API, so show it as-is.
      setError(errorMessage(caught));
      return;
    }

    const { error: signInError } = await createClient().auth.signInWithPassword({
      email: account.email ?? preview.email,
      password,
    });
    if (signInError) {
      setSubmitting(false);
      setError("Your account was created, but we couldn't sign you in. Go to the sign-in page to continue.");
      return;
    }

    router.replace("/mfa/enroll");
  }

  if (previewState === "loading") {
    return (
      <AuthCard title="Accept invite">
        <p className="py-8 text-center text-sm text-muted-foreground">Checking your invite…</p>
      </AuthCard>
    );
  }

  if (previewState === "invalid" || previewState === "error") {
    return (
      <AuthCard title="Accept invite">
        <Notice variant="error">
          {previewState === "invalid"
            ? INVALID_INVITE_MESSAGE
            : "Couldn't check your invite right now. Please reload the page."}
        </Notice>
        <Link
          href="/login"
          className="mt-6 block text-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          Go to sign in
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Accept invite"
      description={
        <>
          Create your admin account for <span className="font-medium text-foreground">{preview?.email}</span>.
        </>
      }
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <FormField
          id="full-name"
          label="Full name"
          autoComplete="name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          required
        />
        <FormField
          id="new-password"
          label="Password"
          type="password"
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          minLength={MIN_PASSWORD_LENGTH}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <FormField
          id="confirm-password"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          required
        />
        {error && <Notice variant="error">{error}</Notice>}
        <Button type="submit" size="lg" className="h-11 w-full text-base" disabled={submitting}>
          {submitting ? "Creating account…" : "Create account"}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Next you&apos;ll set up two-factor authentication with an authenticator app.
        </p>
      </form>
    </AuthCard>
  );
}
