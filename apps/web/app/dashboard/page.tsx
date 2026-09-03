import { Trophy } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { LogoutButton } from "@/features/dashboard/logout-button";
import { requireUser } from "@/lib/auth/session";

export default async function DashboardPage() {
  const user = await requireUser();

  if (user.role !== "COACH" || !user.coachProfile) {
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

  // Every coach has a CoachProfile row from their first authenticated
  // request (see apps/api UsersService.getOrCreateUser), so the narrowing
  // above only ever excludes non-coach roles in practice.
  const coachProfile = user.coachProfile;
  const primarySport = coachProfile.sports.find((sport) => sport.isPrimary);
  const isIncomplete = !primarySport || !coachProfile.primaryAddressCity;

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-6 bg-background px-4 text-center">
      <div className="flex items-center gap-2 text-lg font-medium text-foreground">
        <Trophy className="size-6" />
        Athrivon
      </div>

      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">
          Welcome back, {user.fullName}
        </h1>
        {primarySport && (
          <p className="max-w-sm text-sm text-muted-foreground">
            {primarySport.sport.name} coach
            {coachProfile.primaryAddressCity ? ` in ${coachProfile.primaryAddressCity}` : ""} · ₹
            {primarySport.pricePerSession}/session
          </p>
        )}
      </div>

      {isIncomplete && (
        <div className="flex max-w-sm flex-col items-center gap-3 rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
          <p>
            Your coach profile isn&apos;t filled out yet — athletes won&apos;t be able to
            find you until it is.
          </p>
          <Link
            href="/dashboard/profile"
            className={buttonVariants({ size: "sm", className: "h-9" })}
          >
            Complete your profile
          </Link>
        </div>
      )}

      <LogoutButton />
    </div>
  );
}
