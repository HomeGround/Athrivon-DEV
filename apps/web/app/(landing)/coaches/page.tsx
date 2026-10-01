import { Suspense } from "react";
import { CoachDirectory } from "@/features/coaches/coach-directory";
import { fetchCities, fetchNeighborhoods, fetchSports, fetchVenues } from "@/lib/api/catalog";

export default async function CoachesPage() {
  const [sportOptions, cityOptions, neighborhoodOptions, venueOptions] = await Promise.all([
    fetchSports(),
    fetchCities(),
    fetchNeighborhoods(),
    fetchVenues(),
  ]);

  return (
    <Suspense>
      <CoachDirectory
        sportOptions={sportOptions}
        cityOptions={cityOptions}
        neighborhoodOptions={neighborhoodOptions}
        venueOptions={venueOptions}
      />
    </Suspense>
  );
}
