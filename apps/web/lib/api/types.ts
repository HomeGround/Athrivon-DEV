// Mirrors the shapes returned by the NestJS API (apps/api) — dates arrive as
// ISO strings over JSON, not Date objects, unlike when Prisma was queried
// in-process.

export type DbRole = "ATHLETE" | "COACH" | "COACH_ASSISTANT" | "VENUE";

export interface Sport {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  sortOrder: number;
}

export interface City {
  id: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
}

export interface Neighborhood {
  id: string;
  cityId: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
}

export interface Community {
  id: string;
  neighborhoodId: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
}

/** One neighborhood a coach has marked as a serviceable area. */
export interface CoachServiceableArea {
  id: string;
  neighborhoodId: string;
  neighborhood: Neighborhood;
}

/** Minimal public venue entry, for the Elite Coaches directory's Facility filter — not the full authenticated VenueProfile shape. */
export interface PublicVenue {
  id: string;
  name: string;
  cityId: string | null;
}

export interface CoachSport {
  id: string;
  coachProfileId: string;
  sportId: string;
  sport: Sport;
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
  issuer: string | null;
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

export interface ProgramSchedule {
  id: string;
  programId: string;
  weekday: Weekday;
  startTime: string | null;
  endTime: string | null;
  isActive: boolean;
}

export interface Program {
  id: string;
  sportId: string;
  sport: Sport;
  name: string;
  level: string | null;
  description: string | null;
  regime: string | null;
  durationWeeks: number;
  sessionsPerWeek: number;
  isActive: boolean;
  schedule: ProgramSchedule[];
}

export interface CoachProgram {
  id: string;
  coachProfileId: string;
  programId: string;
  program: Program;
  sortOrder: number;
  createdAt: string;
}

/** One CoachFeedback row, as seen by the coach themselves — same data as PublicCoachTestimonial, with the fuller set of fields their own dashboard needs (the per-section ratings alongside the computed overall one). */
export interface CoachFeedback {
  id: string;
  coachProfileId: string;
  athleteProfileId: string;
  athleteProfile: { fullName: string };
  coachingQualityRating: number;
  communicationRating: number;
  punctualityRating: number;
  valueForMoneyRating: number;
  overallRating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CoachProfile {
  id: string;
  userId: string;
  avatarUrl: string | null;
  coverImageUrl: string | null;
  resumeUrl: string | null;
  resumeFileName: string | null;
  headline: string | null;
  cityId: string | null;
  city: City | null;
  bio: string | null;
  skills: string[];
  isVerified: boolean;
  addressStreet: string | null;
  addressLocality: string | null;
  addressCity: string | null;
  addressState: string | null;
  addressCountry: string | null;
  addressZipcode: string | null;
  serviceableAreas: CoachServiceableArea[];
  sports: CoachSport[];
  experiences: CoachExperience[];
  certifications: CoachCertification[];
  achievements: CoachAchievement[];
  mediaItems: CoachMediaItem[];
  programs: CoachProgram[];
  feedback: CoachFeedback[];
  createdAt: string;
  updatedAt: string;
}

export type AmenityCondition = "GOOD" | "FAIR" | "POOR" | "UNDER_MAINTENANCE";

export type Weekday =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

export interface VenueSportAvailability {
  id: string;
  venueFacilityId: string;
  weekday: Weekday;
  openTime: string | null;
  closeTime: string | null;
  isClosed: boolean;
  createdAt: string;
  updatedAt: string;
}

export type IssueStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";

export interface VenueSportIssue {
  id: string;
  venueFacilityId: string;
  reportedById: string | null;
  description: string;
  status: IssueStatus;
  reportedAt: string;
  resolvedAt: string | null;
}

/** One physical instance of a sport under a venue (a court, a lane, a table, ...) — its own location, condition, weekly hours, and issue log. */
export interface VenueSportFacility {
  id: string;
  venueSportId: string;
  label: string;
  locationLabel: string | null;
  condition: AmenityCondition;
  sortOrder: number;
  availability: VenueSportAvailability[];
  issues: VenueSportIssue[];
  createdAt: string;
  updatedAt: string;
}

export interface VenueSport {
  id: string;
  venueProfileId: string;
  sportId: string;
  sport: Sport;
  rentPerHour: number | null;
  sortOrder: number;
  facilities: VenueSportFacility[];
  createdAt: string;
  updatedAt: string;
}

export interface VenueFeedback {
  id: string;
  venueProfileId: string;
  userId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}

export type VenueMediaType = "IMAGE" | "VIDEO";

export interface VenueMediaItem {
  id: string;
  venueProfileId: string;
  url: string;
  type: VenueMediaType;
  caption: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface VenueProfile {
  communityId: string | null;
  communityNameEntered: string | null;
  id: string;
  userId: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  description: string | null;
  cityId: string | null;
  city: City | null;
  addressStreet: string | null;
  addressLocality: string | null;
  addressCity: string | null;
  addressState: string | null;
  addressCountry: string | null;
  addressZipcode: string | null;
  sportsSupported: VenueSport[];
  amenities: string[];
  mediaItems: VenueMediaItem[];
  feedback: VenueFeedback[];
  createdAt: string;
  updatedAt: string;
}

/** One person an ATHLETE account manages — the account holder's own identity (isSelf) or, for parent accounts, a child added from the dashboard. */
export interface AthleteProfile {
  id: string;
  userId: string;
  isSelf: boolean;
  fullName: string;
  avatarUrl: string | null;
  coverImageUrl: string | null;
  headline: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  addressStreet: string | null;
  addressLocality: string | null;
  addressCity: string | null;
  addressState: string | null;
  addressCountry: string | null;
  addressZipcode: string | null;
  communityVenueName: string | null;
  communityId: string | null;
  cityId: string | null;
  city: City | null;
  emergencyContact: string | null;
  emergencyPhone: string | null;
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
  // ATHLETE-only — whether this account may add child AthleteProfile rows.
  isParent: boolean;
  createdAt: string;
  updatedAt: string;
  athleteProfiles: AthleteProfile[];
  coachProfile: CoachProfile | null;
  venueProfile: VenueProfile | null;
}

export type CoachSort = "recommended" | "rating" | "experience" | "price_low" | "price_high";

/** Card shape returned by GET /api/coaches — the Elite Coaches directory listing. Public, unauthenticated. */
export interface PublicCoachSummary {
  id: string;
  name: string;
  sport: string;
  city: string | null;
  isVerified: boolean;
  avatarUrl: string | null;
  bannerUrl: string | null;
  experienceYears: number;
  pricePerSession: number;
  rating: number;
  reviewCount: number;
}

export interface PublicCoachSportSummary {
  sport: string;
  experienceYears: number;
  pricePerSession: number;
  isPrimary: boolean;
}

/** One CoachFeedback row, shaped for display — doubles as both a review and a testimonial quote. */
export interface PublicCoachTestimonial {
  id: string;
  name: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

/** Full shape returned by GET /api/coaches/:id — the public coach profile page. Public, unauthenticated. */
export interface PublicCoachDetail extends PublicCoachSummary {
  neighborhoods: string[];
  bio: string | null;
  skills: string[];
  sports: PublicCoachSportSummary[];
  experiences: CoachExperience[];
  certifications: CoachCertification[];
  achievements: CoachAchievement[];
  mediaItems: CoachMediaItem[];
  facilities: string[];
  testimonials: PublicCoachTestimonial[];
}
