"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Notice } from "@/components/admin/notice";
import { Button } from "@/components/ui/button";
import { AdminApiError, adminFetch, errorMessage } from "@/lib/admin/client";
import { routeForMfaNext } from "@/lib/admin/mfa";
import { signOutAdmin } from "@/lib/admin/session";
import type { AdminMe } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/client";
import { AdminProvider } from "./admin-context";

/**
 * Client-side gate for every protected admin page: asks the API who the
 * caller is (GET /api/admin/me) and only renders children for a signed-in
 * admin who has completed 2FA. Signed out -> /login, 2FA missing -> the
 * enrol/verify step (adminFetch handles the 401/MFA 403 redirects itself).
 */
export function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [me, setMe] = useState<AdminMe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      try {
        const data = await adminFetch<AdminMe>("/api/admin/me");
        if (cancelled) return;

        const next = routeForMfaNext(data.mfa.next);
        if (next !== "/") {
          router.replace(next);
          return;
        }
        setMe(data);
      } catch (caught) {
        if (cancelled) return;

        if (caught instanceof AdminApiError && caught.status === 403) {
          // Signed in, but not an admin (or deactivated): drop the session.
          await createClient().auth.signOut();
          router.replace("/login?error=no-access");
          return;
        }
        setError(errorMessage(caught));
      }
    }

    void check();
    return () => {
      cancelled = true;
    };
  }, [router, attempt]);

  if (error) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4">
        <Notice variant="error">{error}</Notice>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setError(null);
              setAttempt((current) => current + 1);
            }}
          >
            Try again
          </Button>
          <Button variant="ghost" onClick={() => void signOutAdmin()}>
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading…</div>
    );
  }

  return <AdminProvider value={me}>{children}</AdminProvider>;
}
