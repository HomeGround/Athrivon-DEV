"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import { FormField } from "@/components/admin/form-field";
import { Notice } from "@/components/admin/notice";
import { Button } from "@/components/ui/button";
import { AdminApiError, adminFetch } from "@/lib/admin/client";
import { routeForMfaNext } from "@/lib/admin/mfa";
import type { AdminMe } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/client";
import { AuthCard } from "./auth-card";

const NO_ACCESS_MESSAGE = "This account doesn't have admin access.";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "no-access" ? NO_ACCESS_MESSAGE : null
  );

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      setLoading(false);
      setError("Invalid email or password.");
      return;
    }

    try {
      const me = await adminFetch<AdminMe>("/api/admin/me", { redirectOnAuthError: false });
      router.replace(routeForMfaNext(me.mfa.next));
    } catch (caught) {
      // Signed in with Supabase but not an admin (401/403): leave no session
      // behind and don't say anything more than this.
      await supabase.auth.signOut();
      setLoading(false);
      setError(
        caught instanceof AdminApiError && (caught.status === 401 || caught.status === 403)
          ? NO_ACCESS_MESSAGE
          : "Couldn't reach the server. Please try again."
      );
    }
  }

  return (
    <AuthCard title="Sign in" description="Admin access only. You'll be asked for an authenticator code next.">
      <form className="space-y-5" onSubmit={handleSubmit}>
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="username"
          placeholder="you@athrivon.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        {error && <Notice variant="error">{error}</Notice>}
        <Button type="submit" size="lg" className="h-11 w-full text-base" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthCard>
  );
}
