// Static option catalogs for surfaces still backed by demo data — the
// header's (non-functional) filter chips and the public coach directory's
// mock listings. Coach profile editing now sources sports/cities from the
// real API (see lib/api/catalog.ts) since those are DB-backed; this file
// stays only until the directory/search side gets a real backend too.

export const sportOptions = [
  "Roller Skating",
  "Swimming",
  "Badminton",
  "Tennis",
  "Basketball",
  "Table Tennis",
  "Billiards",
  "Pickleball",
] as const;

export const cityOptions = [
  "Mumbai",
  "Delhi",
  "Bangalore",
  "Hyderabad",
  "Chennai",
  "Kolkata",
  "Pune",
  "Ahmedabad",
] as const;

export type SportOption = (typeof sportOptions)[number];
export type CityOption = (typeof cityOptions)[number];

// Neighborhoods per city, for the coach directory's neighborhood filter —
// scoped to a city since a neighborhood name is only meaningful once a city
// is picked.
export const neighborhoodsByCity: Record<CityOption, readonly string[]> = {
  Mumbai: ["Bandra", "Andheri", "Powai", "Juhu"],
  Delhi: ["Vasant Kunj", "Dwarka", "Saket", "Rohini"],
  Bangalore: ["Koramangala", "Indiranagar", "Whitefield", "HSR Layout"],
  Hyderabad: ["Banjara Hills", "Gachibowli", "Madhapur", "Jubilee Hills"],
  Chennai: ["Adyar", "T. Nagar", "Velachery", "Anna Nagar"],
  Kolkata: ["Salt Lake", "Park Street", "Ballygunge", "New Town"],
  Pune: ["Koregaon Park", "Viman Nagar", "Baner", "Hinjewadi"],
  Ahmedabad: ["Satellite", "Navrangpura", "Bopal", "Vastrapur"],
};

// Facilities per neighborhood, for the coach directory's facility filter —
// scoped to a neighborhood the same way neighborhoods are scoped to a city,
// so each filter step only unlocks once the one before it narrows things
// down. Names are derived from the neighborhood rather than hand-authored,
// since there's no facility backend behind this directory yet.
export const facilitiesByNeighborhood: Record<string, readonly string[]> = Object.fromEntries(
  Object.values(neighborhoodsByCity)
    .flat()
    .map((neighborhood) => [
      neighborhood,
      [`${neighborhood} Sports Complex`, `${neighborhood} Sports Academy`],
    ])
);
