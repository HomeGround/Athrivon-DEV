import { requireCoachUser } from "@/lib/auth/session";

export default async function JourneysPage() {
  await requireCoachUser();

  return (
    <div className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-2 px-4 text-center">
      <h1 className="font-heading text-2xl font-semibold text-foreground">My Journeys</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Coming soon.
      </p>
    </div>
  );
}
