import { VenueFacilitiesManager } from "@/features/venue/facilities/venue-facilities-manager";
import { fetchSports } from "@/lib/api/catalog";
import { requireVenueUser } from "@/lib/auth/session";

export default async function FacilitiesPage() {
  const [user, sportOptions] = await Promise.all([requireVenueUser(), fetchSports()]);

  return <VenueFacilitiesManager profile={user.venueProfile} sportOptions={sportOptions} />;
}
