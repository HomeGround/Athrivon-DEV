"use client";

import { createClient } from "@/lib/supabase/client";

/** Signs the admin out of Supabase (this host only) and returns to the login page. */
export async function signOutAdmin(): Promise<void> {
  await createClient().auth.signOut();
  window.location.assign("/login");
}
