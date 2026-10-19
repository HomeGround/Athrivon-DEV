import type { City, Community, Neighborhood, PublicVenue, Sport } from "./types";

// Public, unauthenticated endpoints — safe to call from a Server Component
// or the browser. Mirrors the URL resolution in lib/auth/session.ts: prefer
// the internal API_URL (server/Docker), fall back to the browser-facing one.
const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/** Active sports, in display order — the platform-wide sport catalog. */
export async function fetchSports(): Promise<Sport[]> {
  const response = await fetch(`${API_URL}/api/sports`, { cache: "no-store" });
  if (!response.ok) throw new Error("Failed to load sports");
  return response.json() as Promise<Sport[]>;
}

/** Active cities, in display order — the platform-wide city catalog. */
export async function fetchCities(): Promise<City[]> {
  const response = await fetch(`${API_URL}/api/cities`, { cache: "no-store" });
  if (!response.ok) throw new Error("Failed to load cities");
  return response.json() as Promise<City[]>;
}

/**
 * All active neighborhoods across every city — the Elite Coaches
 * directory's Neighborhood filter scopes this list to the selected city
 * client-side, same as it already does for sports/cities, rather than
 * re-fetching per city.
 */
export async function fetchNeighborhoods(): Promise<Neighborhood[]> {
  const response = await fetch(`${API_URL}/api/neighborhoods`, { cache: "no-store" });
  if (!response.ok) throw new Error("Failed to load neighborhoods");
  return response.json() as Promise<Neighborhood[]>;
}

/** All active communities (apartment complexes etc.) across every neighborhood — a flat catalog for the "Community/Venue name" picker. */
export async function fetchCommunities(): Promise<Community[]> {
  const response = await fetch(`${API_URL}/api/communities`, { cache: "no-store" });
  if (!response.ok) throw new Error("Failed to load communities");
  return response.json() as Promise<Community[]>;
}

/** Minimal public venue list, for the Elite Coaches directory's Facility filter. */
export async function fetchVenues(): Promise<PublicVenue[]> {
  const response = await fetch(`${API_URL}/api/venues`, { cache: "no-store" });
  if (!response.ok) throw new Error("Failed to load venues");
  return response.json() as Promise<PublicVenue[]>;
}
