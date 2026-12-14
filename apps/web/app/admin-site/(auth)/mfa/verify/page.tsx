import type { Metadata } from "next";
import { MfaVerifyForm } from "@/features/admin/auth/mfa-verify-form";

export const metadata: Metadata = { title: "Two-factor authentication" };

export default function AdminMfaVerifyPage() {
  return <MfaVerifyForm />;
}
