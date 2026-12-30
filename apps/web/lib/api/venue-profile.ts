"use client";

import { apiFetch, apiUpload } from "./client";
import type { VenueMediaItem, VenueMediaType, VenueProfile, VenueSport } from "./types";

export interface ProfileHeaderInput {
  cityId?: string | null;
}

/** Send one: a community from the list, or the typed name if it isn't there. */
export function updateCommunity(input: { communityId?: string; communityName?: string }) {
  return apiFetch<VenueProfile>("/api/venue-profile/community", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export interface SportInput {
  sportId: string;
  rentPerHour: number;
}

export interface AddressInput {
  addressStreet?: string | null;
  addressLocality?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;
  addressZipcode?: string | null;
}

export function updateProfileHeader(input: ProfileHeaderInput) {
  return apiFetch<VenueProfile>("/api/venue-profile/header", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function uploadLogo(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return apiUpload<VenueProfile>("/api/venue-profile/header/logo", formData);
}

export function uploadCoverImage(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return apiUpload<VenueProfile>("/api/venue-profile/header/cover", formData);
}

export function deleteLogo() {
  return apiFetch<VenueProfile>("/api/venue-profile/header/logo", { method: "DELETE" });
}

export function deleteCoverImage() {
  return apiFetch<VenueProfile>("/api/venue-profile/header/cover", { method: "DELETE" });
}

export function updateDescription(description: string) {
  return apiFetch<VenueProfile>("/api/venue-profile/description", {
    method: "PATCH",
    body: JSON.stringify({ description }),
  });
}

export function updateAddress(input: AddressInput) {
  return apiFetch<VenueProfile>("/api/venue-profile/address", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function updateAmenities(amenities: string[]) {
  return apiFetch<VenueProfile>("/api/venue-profile/amenities", {
    method: "PATCH",
    body: JSON.stringify({ amenities }),
  });
}

export function addSport(input: SportInput) {
  return apiFetch<VenueSport>("/api/venue-profile/sports", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateSport(id: string, input: SportInput) {
  return apiFetch<VenueSport>(`/api/venue-profile/sports/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteSport(id: string) {
  return apiFetch<void>(`/api/venue-profile/sports/${id}`, { method: "DELETE" });
}

export function uploadMediaItem(file: File, type: VenueMediaType, caption?: string | null) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("type", type);
  if (caption) formData.append("caption", caption);
  return apiUpload<VenueMediaItem>("/api/venue-profile/media/upload", formData);
}

export function updateMediaCaption(id: string, caption: string | null) {
  return apiFetch<VenueMediaItem>(`/api/venue-profile/media/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ caption }),
  });
}

export function deleteMediaItem(id: string) {
  return apiFetch<void>(`/api/venue-profile/media/${id}`, { method: "DELETE" });
}
