// Signup/login form configuration: the roles a visitor can join as, and the
// fields each role's account-creation form shows. Adding a new role to the
// platform starts here (plus a `Role` enum value in the API's Prisma schema).

import type { DbRole } from "@/lib/api/types";

export const roles = [
  "Athlete / Member",
  "Coach",
  "Coach Assistant",
  "Communities & Venues",
] as const;

export type AuthMode = "signup" | "login";
export type Role = (typeof roles)[number];

export const roleToDbRole: Record<Role, DbRole> = {
  "Athlete / Member": "ATHLETE",
  Coach: "COACH",
  "Coach Assistant": "COACH_ASSISTANT",
  "Communities & Venues": "VENUE",
};

// The signup field that holds the account's display name — most roles use
// "fullName", but venues/facilities use "facilityName".
export const nameFieldByRole: Record<Role, string> = {
  "Athlete / Member": "fullName",
  Coach: "fullName",
  "Coach Assistant": "fullName",
  "Communities & Venues": "facilityName",
};

export interface FieldSpec {
  name: string;
  label: string;
  type: "text" | "email" | "tel" | "number" | "password" | "textarea" | "select";
  placeholder: string;
  optional?: boolean;
  options?: readonly string[];
}

export const roleFields: Record<Role, FieldSpec[]> = {
  "Athlete / Member": [
    { name: "fullName", label: "Full Name", type: "text", placeholder: "Your full name" },
    { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
    { name: "mobile", label: "Mobile Number", type: "tel", placeholder: "+91 XXXXX XXXXX", optional: true },
    { name: "password", label: "Password", type: "password", placeholder: "Min. 8 characters" },
  ],
  // Coaching details (sport, experience, price, certifications, bio) are
  // captured separately in the post-signup onboarding step, not here — this
  // keeps the account-creation form short and matches what the OAuth path
  // can actually carry (Google can't pass along custom profile fields).
  Coach: [
    { name: "fullName", label: "Full Name", type: "text", placeholder: "Your full name" },
    { name: "mobile", label: "Mobile Number", type: "tel", placeholder: "+91 XXXXX XXXXX" },
    { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
    { name: "password", label: "Password", type: "password", placeholder: "Min. 8 characters" },
  ],
  "Coach Assistant": [
    { name: "fullName", label: "Full Name", type: "text", placeholder: "Your full name" },
    { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
    { name: "mobile", label: "Mobile Number", type: "tel", placeholder: "+91 XXXXX XXXXX" },
    { name: "password", label: "Password", type: "password", placeholder: "Min. 8 characters" },
  ],
  "Communities & Venues": [
    { name: "facilityName", label: "Facility Name", type: "text", placeholder: "e.g. Sports Arena Central" },
    { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
    { name: "mobile", label: "Mobile Number", type: "tel", placeholder: "+91 XXXXX XXXXX" },
    { name: "address", label: "Address / Location", type: "text", placeholder: "Full address or area" },
    { name: "sportsSupported", label: "Sports Supported", type: "text", placeholder: "e.g. Badminton, Basketball, Swimming" },
    { name: "amenities", label: "Amenities", type: "text", placeholder: "e.g. Parking, Changing Rooms, Cafeteria, AC Courts…", optional: true },
    { name: "password", label: "Password", type: "password", placeholder: "Min. 8 characters" },
  ],
};
