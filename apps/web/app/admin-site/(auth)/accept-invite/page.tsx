import type { Metadata } from "next";
import { Suspense } from "react";
import { AcceptInviteForm } from "@/features/admin/auth/accept-invite-form";

export const metadata: Metadata = { title: "Accept invite" };

export default function AdminAcceptInvitePage() {
  return (
    <Suspense>
      <AcceptInviteForm />
    </Suspense>
  );
}
