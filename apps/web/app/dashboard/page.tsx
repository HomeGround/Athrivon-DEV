import { Trophy } from "lucide-react";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/features/dashboard/logout-button";
import { VenueDashboardOverview } from "@/features/venue/dashboard/venue-dashboard-overview";
import { requireUser } from "@/lib/auth/session";

// PRE-LAUNCH: the venue dashboard overview below is all dummy/mock data (no
// real booking/session system exists yet to back it) — venues land on My
// Profile instead, same as before this page existed. The component itself
// is untouched; flip to false to restore. See PRE_LAUNCH_CHANGES.md.
const PRE_LAUNCH_HIDE_VENUE_DASHBOARD = true;

// Athletes and coaches land on My Profile by default — this route only
// remains as the generic post-login landing spot for roles that don't have
// a dashboard yet. Venues get a real overview page here instead (mock data
// until a booking/session system exists to back it for real).
export default async function DashboardPage() {
  const user = await requireUser();

  if (user.role === "VENUE" && user.venueProfile && !PRE_LAUNCH_HIDE_VENUE_DASHBOARD) {
    return <VenueDashboardOverview fullName={user.fullName} email={user.email} />;
  }

  if (
    (user.role === "ATHLETE" && user.athleteProfiles.some((profile) => profile.isSelf)) ||
    (user.role === "COACH" && user.coachProfile) ||
    (user.role === "VENUE" && user.venueProfile)
  ) {
    redirect("/dashboard/profile");
  }

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-6 bg-background px-4 text-center">
      <div className="flex items-center gap-2 text-lg font-medium text-foreground">
        <Trophy className="size-6" />
        Athrivon
      </div>
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">
          Welcome, {user.fullName}
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Dashboards for your role are still being built — coach accounts
          are supported first. Check back soon.
        </p>
      </div>
      <LogoutButton />
    </div>
  );
}
