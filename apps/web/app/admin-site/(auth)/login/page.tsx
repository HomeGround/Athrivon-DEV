import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/features/admin/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
