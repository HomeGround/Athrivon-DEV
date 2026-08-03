import { Trophy } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-6 bg-background px-4 text-center">
      <div className="flex items-center gap-2 text-lg font-medium text-foreground">
        <Trophy className="size-6" />
        Athrivon
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">
          Welcome back, Coach
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          This is a placeholder dashboard. The real coach dashboard is still
          being built.
        </p>
      </div>

      <Link href="/sign-up" className={buttonVariants({ size: "lg", className: "h-11" })}>
        Log Out
      </Link>
    </div>
  );
}
