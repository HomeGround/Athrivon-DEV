// Shared by the self-profile card and the child-profile dialog — gender is
// a free-text column (AthleteProfile.gender), but the UI only ever offers
// these three values.
export const GENDER_OPTIONS = ["Male", "Female", "Prefer Not to Say"] as const;
