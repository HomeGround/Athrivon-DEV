"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type SubmitEvent } from "react";
import { validatePassword } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

// The recovery link from the "forgot password" email lands on
// /auth/callback, which exchanges its code for a session and redirects
// here — so by the time this renders, a valid session means the link was
// genuine; no session means it's missing, expired, or already used.
type SessionStatus = "checking" | "valid" | "invalid";
type SubmitStatus = "idle" | "loading" | "error" | "success";

export function UpdatePasswordForm() {
  const router = useRouter();
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>("checking");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSessionStatus(session ? "valid" : "invalid");
    });
  }, []);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const passwordError = validatePassword(password);
    if (passwordError) {
      setStatus("error");
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setStatus("error");
      setError("Passwords do not match");
      return;
    }

    setStatus("loading");
    setError(null);

    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setStatus("error");
      setError(updateError.message);
      return;
    }

    setStatus("success");
    router.push("/dashboard");
  }

  return (
    <div className="flex h-screen w-full items-center justify-center overflow-hidden bg-background px-4 py-6">
      <div className="w-full max-w-md">
        <Card className="rounded-3xl p-8 md:p-10">
          <CardHeader className="px-0 text-center">
            <CardTitle className="text-3xl font-semibold">Set a new password</CardTitle>
            {sessionStatus === "valid" && (
              <CardDescription>Choose a new password for your account.</CardDescription>
            )}
          </CardHeader>

          <CardContent className="px-0">
            {sessionStatus === "checking" && (
              <p className="text-center text-sm text-muted-foreground">Checking your link…</p>
            )}

            {sessionStatus === "invalid" && (
              <div className="space-y-5 text-center">
                <p className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
                  This password reset link is invalid or has expired.
                </p>
                <Link
                  href="/sign-up?mode=forgot-password"
                  className="text-sm font-medium text-foreground underline underline-offset-4 hover:text-foreground/80"
                >
                  Request a new link
                </Link>
              </div>
            )}

            {sessionStatus === "valid" && (
              <form className="space-y-5 text-left" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="8+ chars, 1 uppercase, 1 number, 1 symbol"
                      className="h-11 pr-10"
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setStatus("idle");
                      }}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm Password</Label>
                  <Input
                    id="confirm-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Re-enter your new password"
                    className="h-11"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setStatus("idle");
                    }}
                    required
                  />
                </div>

                {status === "error" && error && (
                  <p className="text-xs font-medium text-destructive">{error}</p>
                )}

                <Button
                  type="submit"
                  size="lg"
                  className="h-11 w-full text-base"
                  disabled={status === "loading" || status === "success"}
                >
                  {status === "loading"
                    ? "Updating…"
                    : status === "success"
                      ? "Password updated"
                      : "Update Password"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
