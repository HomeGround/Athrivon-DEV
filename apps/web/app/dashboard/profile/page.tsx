import { CoachPortfolio } from "@/features/coach/profile/coach-portfolio";
import { requireCoachUser } from "@/lib/auth/session";

export default async function CoachProfilePage() {
  const user = await requireCoachUser();

  return (
    <CoachPortfolio
      profile={user.coachProfile}
      fullName={user.fullName}
      email={user.email}
      mobile={user.mobile}
    />
  );
}
