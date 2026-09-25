import { Suspense } from "react";
import { CoachDirectory } from "@/features/coaches/coach-directory";
import { fetchCities, fetchSports } from "@/lib/api/catalog";

export default async function CoachesPage() {
  const [sportOptions, cityOptions] = await Promise.all([fetchSports(), fetchCities()]);

  return (
    <Suspense>
      <CoachDirectory sportOptions={sportOptions} cityOptions={cityOptions} />
    </Suspense>
  );
}
