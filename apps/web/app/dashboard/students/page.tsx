import { requireCoachUser } from "@/lib/auth/session";

export default async function StudentsPage() {
  await requireCoachUser();

  return (
    <div className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-2 px-4 text-center">
      <h1 className="font-heading text-2xl font-semibold text-foreground">My Students</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        This is where you&apos;ll see the athletes you train — coming soon.
      </p>
    </div>
  );
}
