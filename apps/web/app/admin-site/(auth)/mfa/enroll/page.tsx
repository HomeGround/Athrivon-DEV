import type { Metadata } from "next";
import { MfaEnrollForm } from "@/features/admin/auth/mfa-enroll-form";

export const metadata: Metadata = { title: "Set up two-factor authentication" };

export default function AdminMfaEnrollPage() {
  return <MfaEnrollForm />;
}
