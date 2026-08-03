"use client";

import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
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
import { roleFields, roles, type AuthMode, type FieldSpec, type Role } from "@/lib/auth-roles";

const EASE = [0.16, 1, 0.3, 1] as const;

const DEMO_COACH_EMAIL = "coach@athrivon.com";
const DEMO_COACH_PASSWORD = "athrivon123";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signup");
  const [role, setRole] = useState<Role>(roles[0]);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginStatus, setLoginStatus] = useState<"idle" | "error">("idle");
  const isSignup = mode === "signup";

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setLoginStatus("idle");
  }

  function handleLoginSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loginEmail === DEMO_COACH_EMAIL && loginPassword === DEMO_COACH_PASSWORD) {
      router.push("/dashboard");
    } else {
      setLoginStatus("error");
    }
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back
        </Link>

        <motion.div layout transition={{ layout: { duration: 0.3, ease: EASE } }} className="overflow-hidden rounded-3xl">
        <Card className="rounded-3xl p-8 md:p-10">
        <CardHeader className="px-0 text-center">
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

          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EASE }}
            >
              <CardTitle className="mt-6 text-3xl font-semibold">
                {isSignup ? "Create an account" : "Welcome Back"}
              </CardTitle>
              <CardDescription>
                {isSignup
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
              {isSignup && (
                <div className="mb-6 space-y-2 text-left">
                  <Label>I&apos;m joining as</Label>
                  <Select value={role} onValueChange={(value) => setRole(value as Role)}>
                    <SelectTrigger className="h-11 w-full justify-between">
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

              <form
                className="space-y-5 text-left"
                onSubmit={isSignup ? (event) => event.preventDefault() : handleLoginSubmit}
              >
                {isSignup ? (
                  roleFields[role].map((field) => (
                    <AuthField key={field.name} field={field} />
                  ))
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
                      <a
                        href="#"
                        className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
                      >
                        Forgot password?
                      </a>
                    </div>
                  </>
                )}

                {isSignup && (
                  <label className="flex items-start gap-2 pt-2 text-xs leading-4 text-muted-foreground">
                    <input
                      type="checkbox"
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

                <Button type="submit" size="lg" className="h-11 w-full text-base">
                  {isSignup ? "Create Account" : "Log In"}
                </Button>
              </form>
            </motion.div>
          </AnimatePresence>
        </CardContent>
        </Card>
        </motion.div>
      </div>
    </div>
  );
}

function AuthField({
  field,
  value,
  onChange,
}: {
  field: FieldSpec;
  value?: string;
  onChange?: (value: string) => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const label = field.optional ? `${field.label} (optional)` : field.label;
  const isPassword = field.type === "password";

  return (
    <div className="space-y-2">
      <Label htmlFor={field.name}>{label}</Label>
      {field.type === "textarea" ? (
        <Textarea id={field.name} placeholder={field.placeholder} className="min-h-24" />
      ) : field.type === "select" ? (
        <Select>
          <SelectTrigger id={field.name} className="h-11 w-full justify-between">
            <SelectValue placeholder={field.placeholder} />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((option) => (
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
        />
      )}
    </div>
  );
}
