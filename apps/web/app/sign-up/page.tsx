import { Suspense } from "react";
import { AuthForm } from "@/features/auth/auth-form";

export default function SignUpPage() {
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  );
}
