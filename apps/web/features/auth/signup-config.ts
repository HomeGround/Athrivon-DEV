// Signup/login form configuration: the roles a visitor can join as, and the
// fields each role's account-creation form shows. Adding a new role to the
// platform starts here (plus a `Role` enum value in the API's Prisma schema).
//
// Coach Assistant is deliberately NOT offered here — it exists at the DB
// level (Prisma's Role enum) but assistants don't self-signup; they're
// provisioned by an admin (via an admin page still to be built), not
// through this public form.

import type { DbRole } from "@/lib/api/types";

export const roles = [
  "Athlete / Member",
  "Coach",
  "Communities & Venues",
] as const;

export type AuthMode = "signup" | "login" | "forgot-password";
export type Role = (typeof roles)[number];

export const roleToDbRole: Record<Role, DbRole> = {
  "Athlete / Member": "ATHLETE",
  Coach: "COACH",
  "Communities & Venues": "VENUE",
};

const dbRoleToRole = Object.fromEntries(
  Object.entries(roleToDbRole).map(([role, dbRole]) => [dbRole, role as Role]),
) as Record<DbRole, Role>;

/** Resolves the `?role=` query param used to deep-link into signup with a role
 * preselected (e.g. `/sign-up?role=coach` from the "Register as a Coach"
 * footer link) — falls back to the default role for a missing/unrecognized value. */
export function roleFromQueryParam(param: string | null): Role {
  return dbRoleToRole[(param ?? "").toUpperCase() as DbRole] ?? roles[0];
}

// The signup field that holds the account's display name — most roles use
// "fullName", but venues/facilities use "facilityName".
export const nameFieldByRole: Record<Role, string> = {
  "Athlete / Member": "fullName",
  Coach: "fullName",
  "Communities & Venues": "facilityName",
};

export interface FieldSpec {
  name: string;
  label: string;
  type: "text" | "email" | "tel" | "number" | "password" | "textarea" | "select" | "checkbox";
  placeholder: string;
  optional?: boolean;
  options?: readonly string[];
  /**
   * For type "select" fields whose options can't be listed statically here
   * because they come from a live API catalog — currently only the sport
   * catalog. AuthForm fetches it and supplies {value, label} pairs (value =
   * sportId, label = sport name) at render time.
   */
  dynamicOptions?: "sports";
}

/**
 * A form row: either one full-width field, or a pair rendered side by side
 * (2-column grid) — used to mirror the reference signup mockup's layout for
 * the Coach form (Full Name+Mobile, Primary Sport+Experience, City+Price
 * all paired; everything else full width).
 */
export type FieldRow = FieldSpec | readonly [FieldSpec, FieldSpec];

export const roleFields: Record<Role, FieldRow[]> = {
  "Athlete / Member": [
    { name: "fullName", label: "Full Name", type: "text", placeholder: "Your full name" },
    { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
    { name: "mobile", label: "Mobile Number", type: "tel", placeholder: "+91 XXXXX XXXXX", optional: true },
    // Captured into Supabase user_metadata at signup (see AuthForm's
    // handleSignupSubmit) — how it's persisted at the DB level (a flag on
    // User vs. a separate Parent role/table) is still to be decided.
    {
      name: "isParent",
      label: "I'm a parent signing up on behalf of my child",
      type: "checkbox",
      placeholder: "",
      optional: true,
    },
    { name: "password", label: "Password", type: "password", placeholder: "8+ chars, 1 uppercase, 1 number, 1 symbol" },
  ],
  // Coaching details are captured right here at signup (not a later
  // onboarding step) — see AuthForm's handleSignupSubmit for how they're
  // carried through Supabase's signUp `options.data` metadata, since the
  // actual CoachProfile/CoachSport/Certification rows aren't created until
  // the coach's first authenticated request after confirming their email.
  Coach: [
    [
      { name: "fullName", label: "Full Name", type: "text", placeholder: "Your full name" },
      { name: "mobile", label: "Mobile Number", type: "tel", placeholder: "+91 XXXXX XXXXX" },
    ],
    { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
    [
      {
        name: "primarySportId",
        label: "Primary Sport",
        type: "select",
        placeholder: "Select sport",
        dynamicOptions: "sports",
      },
      { name: "experienceYears", label: "Years of Experience", type: "number", placeholder: "e.g. 5" },
    ],
    [
      {
        name: "city",
        label: "City / Location",
        type: "text",
        placeholder: "Mumbai, Delhi…",
      },
      { name: "pricePerSession", label: "Price Per Session (₹)", type: "number", placeholder: "e.g. 800" },
    ],
    {
      name: "certifications",
      label: "Certifications",
      type: "text",
      placeholder: "e.g. BWF Level 3, ITF Certified…",
    },
    {
      name: "bio",
      label: "Bio",
      type: "textarea",
      placeholder: "Your background, achievements and coaching philosophy…",
      optional: true,
    },
    { name: "password", label: "Password", type: "password", placeholder: "8+ chars, 1 uppercase, 1 number, 1 symbol" },
  ],
  "Communities & Venues": [
    { name: "facilityName", label: "Facility Name", type: "text", placeholder: "e.g. Sports Arena Central" },
    { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
    { name: "mobile", label: "Mobile Number", type: "tel", placeholder: "+91 XXXXX XXXXX" },
    { name: "address", label: "Address / Location", type: "text", placeholder: "Full address or area" },
    { name: "sportsSupported", label: "Sports Supported", type: "text", placeholder: "e.g. Badminton, Basketball, Swimming" },
    { name: "amenities", label: "Amenities", type: "text", placeholder: "e.g. Parking, Changing Rooms, Cafeteria, AC Courts…", optional: true },
    { name: "password", label: "Password", type: "password", placeholder: "8+ chars, 1 uppercase, 1 number, 1 symbol" },
  ],
};
