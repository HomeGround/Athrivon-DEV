"use client";

import { apiFetch, apiUpload } from "./client";
import type {
  CoachAchievement,
  CoachCertification,
  CoachExperience,
  CoachMediaItem,
  CoachMediaType,
  CoachProfile,
  CoachSport,
} from "./types";

export interface ProfileHeaderInput {
  headline?: string | null;
}

export interface SportInput {
  sportId: string;
  experienceYears: number;
  pricePerSession: number;
  isPrimary?: boolean;
}

export interface ExperienceInput {
  title: string;
  organization: string;
  location?: string | null;
  startDate: string;
  endDate?: string | null;
  description?: string | null;
}

export interface CertificationInput {
  title: string;
  issuer?: string | null;
  issueYear?: number | null;
  credentialUrl?: string | null;
}

export interface AchievementInput {
  title: string;
  year?: number | null;
  description?: string | null;
}

export function updateProfileHeader(input: ProfileHeaderInput) {
  return apiFetch<CoachProfile>("/api/coach-profile/header", { method: "PATCH", body: JSON.stringify(input) });
}

/** The coach's catalog city — edited from Contact info now (it gates the serviceable-areas picker), not the header dialog. */
export function updateCity(cityId: string | null) {
  return apiFetch<CoachProfile>("/api/coach-profile/city", { method: "PATCH", body: JSON.stringify({ cityId }) });
}

export function uploadAvatar(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return apiUpload<CoachProfile>("/api/coach-profile/header/avatar", formData);
}

export function uploadCoverImage(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return apiUpload<CoachProfile>("/api/coach-profile/header/cover", formData);
}

export function deleteAvatar() {
  return apiFetch<CoachProfile>("/api/coach-profile/header/avatar", { method: "DELETE" });
}

export function deleteCoverImage() {
  return apiFetch<CoachProfile>("/api/coach-profile/header/cover", { method: "DELETE" });
}

export function uploadResume(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return apiUpload<CoachProfile>("/api/coach-profile/resume", formData);
}

export function deleteResume() {
  return apiFetch<CoachProfile>("/api/coach-profile/resume", { method: "DELETE" });
}

export function addSport(input: SportInput) {
  return apiFetch<CoachSport>("/api/coach-profile/sports", { method: "POST", body: JSON.stringify(input) });
}

export function updateSport(id: string, input: SportInput) {
  return apiFetch<CoachSport>(`/api/coach-profile/sports/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteSport(id: string) {
  return apiFetch<void>(`/api/coach-profile/sports/${id}`, { method: "DELETE" });
}

export function updateBio(bio: string) {
  return apiFetch<CoachProfile>("/api/coach-profile/bio", { method: "PATCH", body: JSON.stringify({ bio }) });
}

export interface AddressFields {
  street?: string | null;
  locality?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  zipcode?: string | null;
}

export interface AddressInput {
  addressStreet?: string | null;
  addressLocality?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;
  addressZipcode?: string | null;
}

export function updateAddress(input: AddressInput) {
  return apiFetch<CoachProfile>("/api/coach-profile/address", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function updateServiceableAreas(neighborhoodIds: string[]) {
  return apiFetch<CoachProfile>("/api/coach-profile/serviceable-areas", {
    method: "PATCH",
    body: JSON.stringify({ neighborhoodIds }),
  });
}

export function updateSkills(skills: string[]) {
  return apiFetch<CoachProfile>("/api/coach-profile/skills", { method: "PATCH", body: JSON.stringify({ skills }) });
}

export function addExperience(input: ExperienceInput) {
  return apiFetch<CoachExperience>("/api/coach-profile/experiences", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateExperience(id: string, input: ExperienceInput) {
  return apiFetch<CoachExperience>(`/api/coach-profile/experiences/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteExperience(id: string) {
  return apiFetch<void>(`/api/coach-profile/experiences/${id}`, { method: "DELETE" });
}

export function addCertification(input: CertificationInput) {
  return apiFetch<CoachCertification>("/api/coach-profile/certifications", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateCertification(id: string, input: CertificationInput) {
  return apiFetch<CoachCertification>(`/api/coach-profile/certifications/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteCertification(id: string) {
  return apiFetch<void>(`/api/coach-profile/certifications/${id}`, { method: "DELETE" });
}

export function addAchievement(input: AchievementInput) {
  return apiFetch<CoachAchievement>("/api/coach-profile/achievements", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateAchievement(id: string, input: AchievementInput) {
  return apiFetch<CoachAchievement>(`/api/coach-profile/achievements/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteAchievement(id: string) {
  return apiFetch<void>(`/api/coach-profile/achievements/${id}`, { method: "DELETE" });
}

export function uploadMediaItem(file: File, type: CoachMediaType, caption?: string | null) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("type", type);
  if (caption) formData.append("caption", caption);
  return apiUpload<CoachMediaItem>("/api/coach-profile/media/upload", formData);
}

export function updateMediaCaption(id: string, caption: string | null) {
  return apiFetch<CoachMediaItem>(`/api/coach-profile/media/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ caption }),
  });
}

export function deleteMediaItem(id: string) {
  return apiFetch<void>(`/api/coach-profile/media/${id}`, { method: "DELETE" });
}
