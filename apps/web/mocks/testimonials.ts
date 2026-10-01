// Dummy total shown in the profile hero, in place of LinkedIn's "N
// connections" — a real implementation would count actual coach-athlete
// relationships once that exists (see the deferred Athlete<->Coach
// relationship). Rating/review count and the testimonial quotes themselves
// are no longer mock data — they're real CoachFeedback rows (see
// lib/api/types.ts's CoachFeedback and testimonials-section.tsx).
export const demoStudentsCoachedCount = 47;
