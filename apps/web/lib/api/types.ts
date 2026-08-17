// Mirrors the shapes returned by the NestJS API (apps/api) — dates arrive as
// ISO strings over JSON, not Date objects, unlike when Prisma was queried
// in-process.

export type DbRole = "ATHLETE" | "COACH" | "COACH_ASSISTANT" | "VENUE";

export interface CoachSport {
  id: string;
  coachProfileId: string;
  sport: string;
  experienceYears: number;
  pricePerSession: number;
  isPrimary: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CoachExperience {
  id: string;
  coachProfileId: string;
  title: string;
  organization: string;
  location: string | null;
  startDate: string;
  endDate: string | null;
  description: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CoachCertification {
  id: string;
  coachProfileId: string;
  title: string;
  issuer: string;
  issueYear: number | null;
  credentialUrl: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CoachAchievement {
  id: string;
  coachProfileId: string;
  title: string;
  year: number | null;
  description: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type CoachMediaType = "IMAGE" | "VIDEO";

export interface CoachMediaItem {
  id: string;
  coachProfileId: string;
  url: string;
  type: CoachMediaType;
  caption: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface CoachProfile {
  id: string;
  userId: string;
  avatarUrl: string | null;
  coverImageUrl: string | null;
  headline: string | null;
  location: string | null;
  bio: string | null;
  skills: string[];
  primaryAddressStreet: string | null;
  primaryAddressLocality: string | null;
  primaryAddressCity: string | null;
  primaryAddressState: string | null;
  primaryAddressCountry: string | null;
  primaryAddressZipcode: string | null;
  temporaryAddressStreet: string | null;
  temporaryAddressLocality: string | null;
  temporaryAddressCity: string | null;
  temporaryAddressState: string | null;
  temporaryAddressCountry: string | null;
  temporaryAddressZipcode: string | null;
  sports: CoachSport[];
  experiences: CoachExperience[];
  certifications: CoachCertification[];
  achievements: CoachAchievement[];
  mediaItems: CoachMediaItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CurrentUser {
  id: string;
  supabaseId: string;
  email: string;
  fullName: string;
  mobile: string | null;
  role: DbRole;
  createdAt: string;
  updatedAt: string;
  coachProfile: CoachProfile | null;
}
