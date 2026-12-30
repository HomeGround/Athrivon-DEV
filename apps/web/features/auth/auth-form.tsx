"use client";

import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type SubmitEvent } from "react";
import { fetchCommunities, fetchNeighborhoods, fetchSports } from "@/lib/api/catalog";
import { CommunityPicker } from "@/features/shared/community-picker";
import type { Community, Neighborhood, Sport } from "@/lib/api/types";
import { validateEmail, validateMobile, validatePassword } from "@/lib/utils";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  nameFieldByRole,
  roleFields,
  roleFromQueryParam,
  roleToDbRole,
  roles,
  type AuthMode,
  type FieldSpec,
  type Role,
} from "./signup-config";
import { createClient } from "@/lib/supabase/client";

const EASE = [0.16, 1, 0.3, 1] as const;

type SignupStatus = "idle" | "loading" | "error" | "check-email";

/**
 * Catches whitespace-only input in required text fields — HTML's native
 * `required` constraint only rejects a truly empty value, so "   " passes it
 * silently. Password/select fields are validated separately (their own
 * dedicated checks), so this only covers plain text/tel/number/email/textarea.
 */
function validateRequiredFields(role: Role, formValues: Record<string, string>): string | null {
  for (const row of roleFields[role]) {
    const fields = Array.isArray(row) ? row : [row];
    for (const field of fields) {
      if (field.optional || field.type === "password" || field.type === "select") continue;
      if (!(formValues[field.name] ?? "").trim()) {
        return `${field.label} is required`;
      }
    }
  }
  return null;
}

/** Coach-only fields beyond the shared ones (name/mobile/email/password) — validated here since they need more than what HTML `required`/`min`/`max` can express. */
function validateCoachFields(formValues: Record<string, string>): string | null {
  if (!formValues.primarySportId) return "Select your primary sport";

  const certifications = (formValues.certifications ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (certifications.length === 0) {
    return "Enter at least one certification";
  }

  return null;
}

export function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<AuthMode>(() => {
    const param = searchParams.get("mode");
    if (param === "login" || param === "forgot-password") return param;
    return "signup";
  });
  const [role, setRole] = useState<Role>(() => roleFromQueryParam(searchParams.get("role")));
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [signupStatus, setSignupStatus] = useState<SignupStatus>("idle");
  const [signupError, setSignupError] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginStatus, setLoginStatus] = useState<"idle" | "loading" | "error">("idle");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStatus, setForgotStatus] = useState<"idle" | "loading" | "error" | "sent">("idle");
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [sports, setSports] = useState<Sport[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const isSignup = mode === "signup";
  const isForgotPassword = mode === "forgot-password";

  // Only the Coach signup form needs the sport catalog (Primary Sport
  // select) — fetched once, lazily, the first time that role is selected.
  useEffect(() => {
    if (role !== "Coach" || sports.length > 0) return;
    fetchSports()
      .then(setSports)
      .catch(() => setSports([]));
  }, [role, sports.length]);

  // Same for the community catalog, which only venues pick at signup.
  useEffect(() => {
    if (role !== "Communities & Venues" || communities.length > 0) return;
    Promise.all([fetchCommunities(), fetchNeighborhoods()])
      .then(([communityList, neighborhoodList]) => {
        setCommunities(communityList);
        setNeighborhoods(neighborhoodList);
      })
      .catch(() => setCommunities([]));
  }, [role, communities.length]);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setLoginStatus("idle");
    setSignupStatus("idle");
    setSignupError(null);
    setForgotStatus("idle");
    setForgotError(null);
  }

  function handleRoleChange(nextRole: Role) {
    setRole(nextRole);
    setFormValues({});
    setSignupStatus("idle");
    setSignupError(null);
  }

  function handleFieldChange(name: string, value: string) {
    setFormValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSignupSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSignupStatus("loading");
    setSignupError(null);

    const email = formValues.email ?? "";
    const password = formValues.password ?? "";
    const mobile = formValues.mobile ?? "";
    const fullName = formValues[nameFieldByRole[role]] ?? "";

    const requiredFieldError = validateRequiredFields(role, formValues);
    if (requiredFieldError) {
      setSignupStatus("error");
      setSignupError(requiredFieldError);
      return;
    }

    const emailError = validateEmail(email);
    if (emailError) {
      setSignupStatus("error");
      setSignupError(emailError);
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setSignupStatus("error");
      setSignupError(passwordError);
      return;
    }

    if (mobile) {
      const mobileError = validateMobile(mobile);
      if (mobileError) {
        setSignupStatus("error");
        setSignupError(mobileError);
        return;
      }
    }

    if (role === "Coach") {
      const coachError = validateCoachFields(formValues);
      if (coachError) {
        setSignupStatus("error");
        setSignupError(coachError);
        return;
      }
    }

    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          mobile,
          role: roleToDbRole[role],
          ...(role === "Athlete / Member" && {
            is_parent: formValues.isParent === "true",
          }),
          ...(role === "Coach" && {
            primary_sport_id: formValues.primarySportId,
            experience_years: Number(formValues.experienceYears),
            city: formValues.city,
            price_per_session: Number(formValues.pricePerSession),
            certifications: (formValues.certifications ?? "")
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
            bio: formValues.bio || undefined,
          }),
          ...(role === "Communities & Venues" && {
            address: formValues.address,
            community_id: formValues.communityId || undefined,
            community_name: formValues.communityName?.trim() || undefined,
            sports_supported: (formValues.sportsSupported ?? "")
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
            amenities: (formValues.amenities ?? "")
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
          }),
        },
      },
    });

    if (error) {
      setSignupStatus("error");
      setSignupError(error.message);
      return;
    }

    // Supabase's documented signal for "this email already belongs to a
    // confirmed account": signUp succeeds with no error and no session, but
    // returns an empty identities array instead of creating a new identity.
    // Without this check, someone re-signing up on an existing email (e.g.
    // to switch role) would be shown "check your email" even though no
    // account or role change actually happened.
    if (data.user && data.user.identities?.length === 0) {
      setSignupStatus("error");
      setSignupError("An account with this email already exists. Please log in instead.");
      return;
    }

    if (data.session) {
      router.push("/dashboard");
      return;
    }

    // Email confirmation is enabled on the Supabase project — no session yet.
    setSignupStatus("check-email");
  }

  async function handleLoginSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginStatus("loading");

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password: loginPassword,
    });

    if (error) {
      setLoginStatus("error");
      return;
    }

    router.push("/dashboard");
  }

  async function handleForgotPasswordSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const emailError = validateEmail(forgotEmail);
    if (emailError) {
      setForgotStatus("error");
      setForgotError(emailError);
      return;
    }

    setForgotStatus("loading");
    setForgotError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/update-password`,
    });

    // Supabase intentionally reports success here whether or not the email
    // has an account, to avoid leaking which emails are registered — so
    // "sent" is shown even on a non-existent email, same as most auth
    // providers' forgot-password flows.
    if (error) {
      setForgotStatus("error");
      setForgotError(error.message);
      return;
    }

    setForgotStatus("sent");
  }

  return (
    <div className="flex h-screen w-full items-center justify-center overflow-hidden bg-background px-4 py-6">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back
        </Link>

        <motion.div layout transition={{ layout: { duration: 0.3, ease: EASE } }} className="overflow-hidden rounded-3xl">
        <Card className="max-h-[85vh] overflow-y-auto rounded-3xl p-8 md:p-10">
        <CardHeader className="px-0 text-center">
          {!isForgotPassword && (
            <div className="mx-auto inline-flex rounded-full border border-border p-1">
              <button
                type="button"
                onClick={() => switchMode("signup")}
                aria-pressed={isSignup}
                className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                  isSignup
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => switchMode("login")}
                aria-pressed={!isSignup}
                className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                  !isSignup
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Log In
              </button>
            </div>
          )}

          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EASE }}
            >
              <CardTitle className="mt-6 text-3xl font-semibold">
                {isForgotPassword ? "Reset your password" : isSignup ? "Create an account" : "Welcome Back"}
              </CardTitle>
              <CardDescription>
                {isForgotPassword
                  ? "Enter your email and we'll send you a link to reset your password."
                  : isSignup
                    ? "Join the Athrivon community"
                    : "Sign in to continue your sports journey"}
              </CardDescription>
            </motion.div>
          </AnimatePresence>
        </CardHeader>

        <CardContent className="px-0">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EASE }}
            >
              {isForgotPassword ? (
                forgotStatus === "sent" ? (
                  <div className="space-y-5 text-left">
                    <p className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
                      If an account exists for {forgotEmail}, we&apos;ve sent a link to reset your
                      password.
                    </p>
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="text-sm font-medium text-foreground underline underline-offset-4 hover:text-foreground/80"
                    >
                      Back to log in
                    </button>
                  </div>
                ) : (
                  <form className="space-y-5 text-left" onSubmit={handleForgotPasswordSubmit}>
                    <AuthField
                      field={{
                        name: "forgot-email",
                        label: "Email",
                        type: "email",
                        placeholder: "you@example.com",
                      }}
                      value={forgotEmail}
                      onChange={(value) => {
                        setForgotEmail(value);
                        setForgotStatus("idle");
                      }}
                    />

                    {forgotStatus === "error" && forgotError && (
                      <p className="text-xs font-medium text-destructive">{forgotError}</p>
                    )}

                    <Button
                      type="submit"
                      size="lg"
                      className="h-11 w-full text-base"
                      disabled={forgotStatus === "loading"}
                    >
                      {forgotStatus === "loading" ? "Sending…" : "Send Reset Link"}
                    </Button>

                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="block text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
                    >
                      Back to log in
                    </button>
                  </form>
                )
              ) : (
                <>
                  {isSignup && (
                    <div className="mb-6 space-y-2 text-left">
                      <Label required>I&apos;m joining as</Label>
                      <Select value={role} onValueChange={(value) => handleRoleChange(value as Role)}>
                        <SelectTrigger className="h-11! w-full justify-between">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {roles.map((item) => (
                            <SelectItem key={item} value={item}>
                              {item}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {isSignup && signupStatus === "check-email" ? (
                    <p className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
                      Check your email to confirm your account, then log in.
                    </p>
                  ) : (
                    <form
                      className="space-y-5 text-left"
                      onSubmit={isSignup ? handleSignupSubmit : handleLoginSubmit}
                    >
                      {isSignup ? (
                        roleFields[role].map((row, index) =>
                          Array.isArray(row) ? (
                            <div key={index} className="grid grid-cols-2 gap-4">
                              {row.map((field) => (
                                <AuthField
                                  key={field.name}
                                  field={field}
                                  value={formValues[field.name] ?? ""}
                                  onChange={(value) => handleFieldChange(field.name, value)}
                                  sports={sports}
                                />
                              ))}
                            </div>
                          ) : (
                            <AuthField
                              key={(row as FieldSpec).name}
                              field={row as FieldSpec}
                              value={formValues[(row as FieldSpec).name] ?? ""}
                              onChange={(value) => handleFieldChange((row as FieldSpec).name, value)}
                              sports={sports}
                            />
                          )
                        )
                      ) : (
                        <>
                          <AuthField
                            field={{
                              name: "login-email",
                              label: "Email",
                              type: "email",
                              placeholder: "you@example.com",
                            }}
                            value={loginEmail}
                            onChange={(value) => {
                              setLoginEmail(value);
                              setLoginStatus("idle");
                            }}
                          />
                          <AuthField
                            field={{
                              name: "login-password",
                              label: "Password",
                              type: "password",
                              placeholder: "Min. 8 characters",
                            }}
                            value={loginPassword}
                            onChange={(value) => {
                              setLoginPassword(value);
                              setLoginStatus("idle");
                            }}
                          />
                          <div className="flex items-center justify-between">
                            {loginStatus === "error" ? (
                              <p className="text-xs font-medium text-destructive">
                                Invalid email or password
                              </p>
                            ) : (
                              <span />
                            )}
                            <button
                              type="button"
                              onClick={() => switchMode("forgot-password")}
                              className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
                            >
                              Forgot password?
                            </button>
                          </div>
                        </>
                      )}

                      {isSignup && role === "Communities & Venues" && (
                        <div className="space-y-2">
                          <Label htmlFor="signup-community">Community (optional)</Label>
                          <CommunityPicker
                            id="signup-community"
                            value={formValues.communityId ?? ""}
                            onChange={(value) => handleFieldChange("communityId", value)}
                            communities={communities}
                            neighborhoods={neighborhoods}
                            emptyMessage="Not in our list. Type its name below."
                          />
                          {!formValues.communityId && (
                            <Input
                              aria-label="Community name, if not listed"
                              placeholder="Not listed? Type your community name"
                              className="h-11"
                              maxLength={100}
                              value={formValues.communityName ?? ""}
                              onChange={(event) => handleFieldChange("communityName", event.target.value)}
                            />
                          )}
                        </div>
                      )}

                      {isSignup && signupStatus === "error" && signupError && (
                        <p className="text-xs font-medium text-destructive">{signupError}</p>
                      )}

                      {isSignup && (
                        <label className="flex items-start gap-2 pt-2 text-xs leading-4 text-muted-foreground">
                          <input
                            type="checkbox"
                            required
                            className="mt-0.5 size-3.5 shrink-0 rounded-sm border border-input"
                          />
                          <span>
                            By creating an account, you agree to our{" "}
                            <a href="#" className="font-medium underline underline-offset-2">
                              Terms and Services
                            </a>{" "}
                            and{" "}
                            <a href="#" className="font-medium underline underline-offset-2">
                              Privacy Policy
                            </a>
                          </span>
                        </label>
                      )}

                      <Button
                        type="submit"
                        size="lg"
                        className="h-11 w-full text-base"
                        disabled={isSignup ? signupStatus === "loading" : loginStatus === "loading"}
                      >
                        {isSignup
                          ? role === "Coach"
                            ? signupStatus === "loading"
                              ? "Submitting…"
                              : "Submit Application"
                            : signupStatus === "loading"
                              ? "Creating Account…"
                              : "Create Account"
                          : loginStatus === "loading"
                            ? "Logging In…"
                            : "Log In"}
                      </Button>
                    </form>
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </CardContent>
        </Card>
        </motion.div>
      </div>
    </div>
  );
}

// Coach-only number fields — kept out of FieldSpec since it's the one place
// that needs per-field min/max, not worth a generic mechanism for two cases.
const NUMBER_FIELD_LIMITS: Record<string, { min: number; max?: number }> = {
  experienceYears: { min: 0, max: 60 },
  pricePerSession: { min: 1 },
};

function AuthField({
  field,
  value,
  onChange,
  sports,
}: {
  field: FieldSpec;
  value?: string;
  onChange?: (value: string) => void;
  /** Only read when field.dynamicOptions === "sports". */
  sports?: Sport[];
}) {
  const [showPassword, setShowPassword] = useState(false);
  const label = field.optional ? `${field.label} (optional)` : field.label;
  const isPassword = field.type === "password";
  const required = !field.optional;
  const numberLimits = NUMBER_FIELD_LIMITS[field.name];

  if (field.type === "checkbox") {
    return (
      <label className="flex items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          id={field.name}
          checked={value === "true"}
          onChange={(event) => onChange?.(event.target.checked ? "true" : "false")}
          className="size-4 shrink-0 rounded-sm border border-input"
        />
        {field.label}
      </label>
    );
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={field.name} required={required}>
        {label}
      </Label>
      {field.type === "textarea" ? (
        <Textarea
          id={field.name}
          placeholder={field.placeholder}
          className="min-h-24"
          value={value}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
          required={required}
        />
      ) : field.type === "select" ? (
        <Select
          value={value}
          onValueChange={(next) => onChange?.(next ?? "")}
          // base-ui's Select.Value shows the raw value in the trigger unless
          // `items` is given — needed here since sport options are id/name
          // pairs, not the value===label strings the other roles' fields use.
          items={
            field.dynamicOptions === "sports"
              ? sports?.map((sport) => ({ value: sport.id, label: sport.name }))
              : undefined
          }
        >
          <SelectTrigger id={field.name} className="h-11! w-full justify-between">
            <SelectValue placeholder={field.placeholder} />
          </SelectTrigger>
          <SelectContent>
            {field.dynamicOptions === "sports"
              ? sports?.map((sport) => (
                  <SelectItem key={sport.id} value={sport.id}>
                    {sport.name}
                  </SelectItem>
                ))
              : field.options?.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
          </SelectContent>
        </Select>
      ) : isPassword ? (
        <div className="relative">
          <Input
            id={field.name}
            type={showPassword ? "text" : "password"}
            placeholder={field.placeholder}
            className="h-11 pr-10"
            value={value}
            onChange={onChange ? (event) => onChange(event.target.value) : undefined}
            required={required}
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
      ) : (
        <Input
          id={field.name}
          type={field.type}
          placeholder={field.placeholder}
          className="h-11"
          value={value}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
          required={required}
          {...(numberLimits && { min: numberLimits.min, max: numberLimits.max })}
        />
      )}
    </div>
  );
}
