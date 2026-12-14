"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type SubmitEvent } from "react";
import { Notice } from "@/components/admin/notice";
import { Button } from "@/components/ui/button";
import { signOutAdmin } from "@/lib/admin/session";
import { createClient } from "@/lib/supabase/client";
import { AuthCard } from "./auth-card";
import { CodeField } from "./code-field";

export function MfaVerifyForm() {
  const router = useRouter();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (cancelled) return;
      if (!session) {
        router.replace("/login");
        return;
      }

      const { data, error: listError } = await supabase.auth.mfa.listFactors();
      if (cancelled) return;
      if (listError) {
        setError(listError.message);
      } else if (data.totp.length === 0) {
        // Nothing to verify against yet.
        router.replace("/mfa/enroll");
        return;
      } else {
        setFactorId(data.totp[0].id);
      }
      setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!factorId) return;
    setSubmitting(true);
    setError(null);

    const supabase = createClient();
    const challenge = await supabase.auth.mfa.challenge({ factorId });
    if (challenge.error) {
      setSubmitting(false);
      setError(challenge.error.message);
      return;
    }

    const verify = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.data.id, code });
    if (verify.error) {
      setSubmitting(false);
      setCode("");
      setError("That code didn't work. Check your authenticator app and try again.");
      return;
    }

    await supabase.auth.refreshSession();
    router.replace("/");
  }

  return (
    <AuthCard title="Two-factor authentication" description="Enter the 6-digit code from your authenticator app.">
      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>
      ) : (
        <form className="space-y-5" onSubmit={handleSubmit}>
          <CodeField value={code} onChange={setCode} />
          {error && <Notice variant="error">{error}</Notice>}
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full text-base"
            disabled={submitting || !factorId || code.length !== 6}
          >
            {submitting ? "Verifying…" : "Verify"}
          </Button>
        </form>
      )}
      <button
        type="button"
        onClick={() => void signOutAdmin()}
        className="mt-6 block w-full text-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        Sign out
      </button>
    </AuthCard>
  );
}
