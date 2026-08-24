import type { City, Sport } from "./types";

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
