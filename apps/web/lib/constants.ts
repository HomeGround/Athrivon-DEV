// Platform-wide option catalogs, shared across roles and features (signup,
// header filters, coach directory, profile editing). When these move to the
// database, this file becomes the single place to swap for an API call.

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

export const cityOptions = [
  "Mumbai",
  "Delhi",
  "Bangalore",
  "Hyderabad",
  "Chennai",
  "Kolkata",
  "Pune",
  "Ahmedabad",
] as const;

export type SportOption = (typeof sportOptions)[number];
export type CityOption = (typeof cityOptions)[number];
