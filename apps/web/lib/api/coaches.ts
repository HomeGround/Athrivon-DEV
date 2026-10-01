"use client";

import type { CoachSort, PublicCoachDetail, PublicCoachSummary } from "./types";

// Public, unauthenticated endpoints, called from the browser (unlike
// catalog.ts's server-side fetches) — the Elite Coaches directory and coach
// profile must work for a signed-out visitor, so these never attach an auth
// token (see lib/api/client.ts's apiFetch, which requires one).
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export interface CoachFilters {
  q?: string;
  sportId?: string;
  cityId?: string;
  neighborhoodId?: string;
  venueId?: string;
  sort?: CoachSort;
}

export async function fetchCoaches(filters: CoachFilters = {}): Promise<PublicCoachSummary[]> {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.sportId) params.set("sportId", filters.sportId);
  if (filters.cityId) params.set("cityId", filters.cityId);
  if (filters.neighborhoodId) params.set("neighborhoodId", filters.neighborhoodId);
  if (filters.venueId) params.set("venueId", filters.venueId);
  if (filters.sort) params.set("sort", filters.sort);

  const query = params.toString();
  const response = await fetch(`${API_URL}/api/coaches${query ? `?${query}` : ""}`, {
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Failed to load coaches");
  return response.json() as Promise<PublicCoachSummary[]>;
}

/** Returns null for a 404 (unknown id, or a coach not yet public) rather than throwing — callers render a "not found" state either way. */
export async function fetchCoachById(id: string): Promise<PublicCoachDetail | null> {
  const response = await fetch(`${API_URL}/api/coaches/${id}`, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Failed to load coach");
  return response.json() as Promise<PublicCoachDetail>;
}
