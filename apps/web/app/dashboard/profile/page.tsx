import { redirect } from "next/navigation";
import { AthleteProfileCard } from "@/features/athlete/profile/athlete-profile-card";
import { CoachPortfolio } from "@/features/coach/profile/coach-portfolio";
import { VenuePortfolio } from "@/features/venue/profile/venue-portfolio";
import { fetchCities, fetchCommunities, fetchNeighborhoods, fetchSports } from "@/lib/api/catalog";
import { requireUser } from "@/lib/auth/session";

// One route serves every role's profile page — branching here (rather than
// calling requireCoachUser()/requireVenueUser(), which each independently
// fetch+redirect) avoids double-fetching the current user just to figure
// out which portfolio to render.
export default async function ProfilePage() {
  const [user, sportOptions, cityOptions, neighborhoodOptions, communityOptions] = await Promise.all([
    requireUser(),
    fetchSports(),
    fetchCities(),
    fetchNeighborhoods(),
    fetchCommunities(),
  ]);

  if (user.role === "ATHLETE") {
    const selfProfile = user.athleteProfiles.find((profile) => profile.isSelf);
    if (selfProfile) {
      return (
        <AthleteProfileCard
          profile={selfProfile}
          email={user.email}
          mobile={user.mobile}
          isParent={user.isParent}
          childCount={user.athleteProfiles.length - 1}
          communityOptions={communityOptions}
          neighborhoodOptions={neighborhoodOptions}
        />
      );
    }
  }

  if (user.role === "COACH" && user.coachProfile) {
    return (
      <CoachPortfolio
        profile={user.coachProfile}
        fullName={user.fullName}
        email={user.email}
        mobile={user.mobile}
        sportOptions={sportOptions}
        cityOptions={cityOptions}
        neighborhoodOptions={neighborhoodOptions}
      />
    );
  }

  if (user.role === "VENUE" && user.venueProfile) {
    return (
      <VenuePortfolio
        profile={user.venueProfile}
        fullName={user.fullName}
        email={user.email}
        mobile={user.mobile}
        sportOptions={sportOptions}
        cityOptions={cityOptions}
        communityOptions={communityOptions}
        neighborhoodOptions={neighborhoodOptions}
      />
    );
  }

  redirect("/dashboard");
}
