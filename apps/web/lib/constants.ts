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
