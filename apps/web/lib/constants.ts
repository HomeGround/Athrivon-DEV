// Static option catalogs for surfaces still backed by demo data — currently
// just the header's non-functional filter chips. Coach profile editing and
// the Elite Coaches directory now source sports/cities/neighborhoods/venues
// from the real API (see lib/api/catalog.ts) since those are DB-backed.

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
