import "server-only";
import { redirect } from "next/navigation";
import type { AthleteProfile, CoachProfile, CurrentUser, VenueProfile } from "@/lib/api/types";
import { createClient } from "@/lib/supabase/server";

// Server-side requests (this file only runs on the server) prefer `API_URL`
// over the public var — inside Docker, the browser reaches the API at a
// host-published port (`NEXT_PUBLIC_API_URL`, inlined into the client
// bundle), but the web *container* reaches it at the internal compose
// network address (`API_URL`, runtime-only, never sent to the browser).
// Outside Docker both resolve to the same localhost URL, so only one needs
// to be set.
const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/** Server-only: the current signed-in user's app row (fetched from the API), or null if signed out. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) return null;

  const response = await fetch(`${API_URL}/api/users/me`, {
    headers: { Authorization: `Bearer ${session.access_token}` },
    cache: "no-store",
  });

  if (!response.ok) return null;

  return response.json() as Promise<CurrentUser>;
}

/** Server-only: the signed-in user, or a redirect to the login page. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-up?mode=login");
  return user;
}

/** A signed-in coach — `coachProfile` is guaranteed present (the API creates it on the coach's first authenticated request). */
export type CoachUser = CurrentUser & { coachProfile: CoachProfile };

/**
 * Server-only: the signed-in coach, or a redirect — to login when signed
 * out, to /dashboard when signed in as any other role. Use this in every
 * coach-only page so role gating stays in one place.
 */
export async function requireCoachUser(): Promise<CoachUser> {
  const user = await requireUser();
  if (user.role !== "COACH" || !user.coachProfile) redirect("/dashboard");
  return { ...user, coachProfile: user.coachProfile };
}

/** A signed-in venue — `venueProfile` is guaranteed present (the API creates it on the venue's first authenticated request). */
export type VenueUser = CurrentUser & { venueProfile: VenueProfile };

/**
 * Server-only: the signed-in venue, or a redirect — to login when signed
 * out, to /dashboard when signed in as any other role. Use this in every
 * venue-only page so role gating stays in one place.
 */
export async function requireVenueUser(): Promise<VenueUser> {
  const user = await requireUser();
  if (user.role !== "VENUE" || !user.venueProfile) redirect("/dashboard");
  return { ...user, venueProfile: user.venueProfile };
}

/** A signed-in athlete — `selfProfile` is guaranteed present (the API creates it on the athlete's first authenticated request); `childProfiles` is empty for a non-parent account. */
export type AthleteUser = CurrentUser & {
  selfProfile: AthleteProfile;
  childProfiles: AthleteProfile[];
};

/**
 * Server-only: the signed-in athlete, or a redirect — to login when signed
 * out, to /dashboard when signed in as any other role. Use this in every
 * athlete-only page so role gating stays in one place.
 */
export async function requireAthleteUser(): Promise<AthleteUser> {
  const user = await requireUser();
  const selfProfile = user.athleteProfiles.find((profile) => profile.isSelf);
  if (user.role !== "ATHLETE" || !selfProfile) redirect("/dashboard");

  return {
    ...user,
    selfProfile,
    childProfiles: user.athleteProfiles.filter((profile) => !profile.isSelf),
  };
}

export type { CurrentUser };
