"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type SubmitEvent } from "react";
import { Notice } from "@/components/admin/notice";
import { Button } from "@/components/ui/button";
import { signOutAdmin } from "@/lib/admin/session";
import { createClient } from "@/lib/supabase/client";
import { AuthCard } from "./auth-card";
import { CodeField } from "./code-field";

type Enrollment = { factorId: string; qrCode: string; secret: string };

/** Removes TOTP factors left over from an abandoned enrolment, which would block a new one. */
async function removeUnverifiedFactors(): Promise<void> {
  const supabase = createClient();
  const { data } = await supabase.auth.mfa.listFactors();
  const stale = (data?.all ?? []).filter((factor) => factor.factor_type === "totp" && factor.status === "unverified");
  await Promise.all(stale.map((factor) => supabase.auth.mfa.unenroll({ factorId: factor.id })));
}

export function MfaEnrollForm() {
  const router = useRouter();
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startEnrollment = useCallback(async () => {
    setLoading(true);
    setError(null);
    const supabase = createClient();

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      router.replace("/login");
      return;
    }

    // Clear any unverified leftover first, then enrol. If the first attempt
    // still fails (e.g. a factor appeared meanwhile), clean up and retry once.
    await removeUnverifiedFactors();
    let result = await supabase.auth.mfa.enroll({ factorType: "totp" });
    if (result.error) {
      await removeUnverifiedFactors();
      result = await supabase.auth.mfa.enroll({ factorType: "totp" });
    }

    if (result.error || !result.data) {
      setError(result.error?.message ?? "Couldn't start two-factor setup. Please try again.");
    } else {
      setEnrollment({
        factorId: result.data.id,
        qrCode: result.data.totp.qr_code,
        secret: result.data.totp.secret,
      });
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    // Kick off enrolment once on mount; startEnrollment sets state only after awaiting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void startEnrollment();
  }, [startEnrollment]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enrollment) return;
    setSubmitting(true);
    setError(null);

    const supabase = createClient();
    const challenge = await supabase.auth.mfa.challenge({ factorId: enrollment.factorId });
    if (challenge.error) {
      setSubmitting(false);
      setError(challenge.error.message);
      return;
    }

    const verify = await supabase.auth.mfa.verify({
      factorId: enrollment.factorId,
      challengeId: challenge.data.id,
      code,
    });
    if (verify.error) {
      setSubmitting(false);
      setCode("");
      setError("That code didn't work. Check your authenticator app and try again.");
      return;
    }

    // The new token only carries aal2 after a refresh.
    await supabase.auth.refreshSession();
    router.replace("/");
  }

  return (
    <AuthCard
      title="Set up two-factor authentication"
      description="Scan the QR code with an authenticator app (Google Authenticator, 1Password, Authy…), then enter the 6-digit code it shows."
    >
      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Preparing…</p>
      ) : !enrollment ? (
        <div className="space-y-4">
          {error && <Notice variant="error">{error}</Notice>}
          <Button variant="outline" className="w-full" onClick={() => void startEnrollment()}>
            Try again
          </Button>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="flex justify-center">
            {/* SVG data URI from Supabase — next/image has nothing to optimise here. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={enrollment.qrCode} alt="Authenticator QR code" className="size-48 rounded-lg bg-white p-2" />
          </div>
          <div className="space-y-1 text-center">
            <p className="text-xs text-muted-foreground">Can&apos;t scan? Enter this key manually:</p>
            <code className="block rounded-lg bg-muted px-3 py-2 font-mono text-sm tracking-wider break-all select-all">
              {enrollment.secret}
            </code>
          </div>
          <CodeField value={code} onChange={setCode} />
          {error && <Notice variant="error">{error}</Notice>}
          <Button type="submit" size="lg" className="h-11 w-full text-base" disabled={submitting || code.length !== 6}>
            {submitting ? "Verifying…" : "Verify and continue"}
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
