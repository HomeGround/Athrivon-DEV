export const roles = [
  "Athlete / Member",
  "Coach",
  "Coach Assistant",
  "Communities & Venues",
] as const;

export const sportOptions = [
  "Roller Skating",
  "Swimming",
  "Badminton",
  "Tennis",
  "Basketball",
  "Table Tennis",
  "Billiards",
  "Pickleball",
] as const;

export type AuthMode = "signup" | "login";
export type Role = (typeof roles)[number];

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
  Coach: [
    { name: "fullName", label: "Full Name", type: "text", placeholder: "Your full name" },
    { name: "mobile", label: "Mobile Number", type: "tel", placeholder: "+91 XXXXX XXXXX" },
    { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
    { name: "primarySport", label: "Primary Sport", type: "select", placeholder: "Select sport", options: sportOptions },
    { name: "experience", label: "Years of Experience", type: "number", placeholder: "0" },
    { name: "location", label: "City / Location", type: "text", placeholder: "Mumbai, Delhi…" },
    { name: "price", label: "Price Per Session (₹)", type: "number", placeholder: "e.g. 800" },
    { name: "certifications", label: "Certifications", type: "text", placeholder: "e.g. BWF Level 3, ITF Certified…" },
    { name: "bio", label: "Bio", type: "textarea", placeholder: "Your background, achievements and coaching philosophy…", optional: true },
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
