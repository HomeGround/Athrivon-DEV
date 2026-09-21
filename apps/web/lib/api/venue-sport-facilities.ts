"use client";

// Client API for individual facility instances under a venue sport (a
// court, a lane, a table, ...) — each has its own location/condition,
// weekly availability, and issue log. Kept separate from venue-profile.ts,
// which covers the sport-level rent and the venue's own
// header/description/address/media CRUD.

import { apiFetch } from "./client";
import type {
  AmenityCondition,
  IssueStatus,
  VenueSportAvailability,
  VenueSportFacility,
  VenueSportIssue,
  Weekday,
} from "./types";

export interface FacilityInput {
  label: string;
  locationLabel?: string | null;
  condition?: AmenityCondition;
}

export function addFacility(sportId: string, input: FacilityInput) {
  return apiFetch<VenueSportFacility>(`/api/venue-profile/sports/${sportId}/facilities`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateFacility(sportId: string, facilityId: string, input: FacilityInput) {
  return apiFetch<VenueSportFacility>(
    `/api/venue-profile/sports/${sportId}/facilities/${facilityId}`,
    { method: "PATCH", body: JSON.stringify(input) }
  );
}

export function deleteFacility(sportId: string, facilityId: string) {
  return apiFetch<void>(`/api/venue-profile/sports/${sportId}/facilities/${facilityId}`, {
    method: "DELETE",
  });
}

export interface AvailabilityDayInput {
  weekday: Weekday;
  openTime?: string | null;
  closeTime?: string | null;
  isClosed?: boolean;
}

export function setFacilityAvailability(
  sportId: string,
  facilityId: string,
  days: AvailabilityDayInput[]
) {
  return apiFetch<VenueSportAvailability[]>(
    `/api/venue-profile/sports/${sportId}/facilities/${facilityId}/availability`,
    { method: "PUT", body: JSON.stringify({ days }) }
  );
}

export function addFacilityIssue(sportId: string, facilityId: string, description: string) {
  return apiFetch<VenueSportIssue>(
    `/api/venue-profile/sports/${sportId}/facilities/${facilityId}/issues`,
    { method: "POST", body: JSON.stringify({ description }) }
  );
}

export function updateFacilityIssueStatus(
  sportId: string,
  facilityId: string,
  issueId: string,
  status: IssueStatus
) {
  return apiFetch<VenueSportIssue>(
    `/api/venue-profile/sports/${sportId}/facilities/${facilityId}/issues/${issueId}`,
    { method: "PATCH", body: JSON.stringify({ status }) }
  );
}
