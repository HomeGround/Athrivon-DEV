"use client";

import { apiFetch, apiUpload } from "./client";
import type { AthleteProfile } from "./types";

export interface AthleteProfileInput {
  fullName?: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  addressStreet?: string | null;
  addressLocality?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;
  addressZipcode?: string | null;
  communityVenueName?: string | null;
  communityId?: string | null;
  headline?: string | null;
  cityId?: string | null;
  emergencyContact?: string | null;
  emergencyPhone?: string | null;
}

export interface CreateChildProfileInput extends AthleteProfileInput {
  fullName: string;
}

export function listAthleteProfiles() {
  return apiFetch<AthleteProfile[]>("/api/athlete-profile");
}

export function updateAthleteProfile(profileId: string, input: AthleteProfileInput) {
  return apiFetch<AthleteProfile>(`/api/athlete-profile/${profileId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

/** Parent accounts only (`user.isParent`) — the API returns 403 for a plain athlete account. */
export function addChildProfile(input: CreateChildProfileInput) {
  return apiFetch<AthleteProfile>("/api/athlete-profile/children", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function removeChildProfile(profileId: string) {
  return apiFetch<void>(`/api/athlete-profile/${profileId}`, { method: "DELETE" });
}

export function uploadAthleteAvatar(profileId: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return apiUpload<AthleteProfile>(`/api/athlete-profile/${profileId}/avatar`, formData);
}

export function deleteAthleteAvatar(profileId: string) {
  return apiFetch<AthleteProfile>(`/api/athlete-profile/${profileId}/avatar`, {
    method: "DELETE",
  });
}

export function uploadAthleteCoverImage(profileId: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return apiUpload<AthleteProfile>(`/api/athlete-profile/${profileId}/cover`, formData);
}

export function deleteAthleteCoverImage(profileId: string) {
  return apiFetch<AthleteProfile>(`/api/athlete-profile/${profileId}/cover`, {
    method: "DELETE",
  });
}
