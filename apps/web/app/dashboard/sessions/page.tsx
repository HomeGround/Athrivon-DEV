import { SessionsDemo } from "@/features/coach/sessions/sessions-demo";
import { requireCoachUser } from "@/lib/auth/session";

export default async function SessionsPage() {
  await requireCoachUser();

  return <SessionsDemo />;
}
