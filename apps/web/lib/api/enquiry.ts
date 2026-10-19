"use client";

// Public, unauthenticated endpoint — submitted anonymously from the landing
// page's Program Enquiry form, so unlike lib/api/client.ts's apiFetch, this
// never attaches a Supabase access token (there may not be one at all).
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export interface ProgramEnquiryInput {
  fullName: string;
  mobile: string;
  email: string;
  sport: string;
  skillLevel: string;
  preferredLocation: string;
  message?: string | null;
}

export async function submitProgramEnquiry(input: ProgramEnquiryInput): Promise<void> {
  const response = await fetch(`${API_URL}/api/enquiries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? "Failed to submit enquiry");
  }
}
