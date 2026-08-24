import { CoachPortfolio } from "@/features/coach/profile/coach-portfolio";
import { fetchCities, fetchSports } from "@/lib/api/catalog";
import { requireCoachUser } from "@/lib/auth/session";

export default async function CoachProfilePage() {
  const [user, sportOptions, cityOptions] = await Promise.all([
    requireCoachUser(),
    fetchSports(),
    fetchCities(),
  ]);

  return (
    <CoachPortfolio
      profile={user.coachProfile}
      fullName={user.fullName}
      email={user.email}
      mobile={user.mobile}
      sportOptions={sportOptions}
      cityOptions={cityOptions}
    />
  );
}
