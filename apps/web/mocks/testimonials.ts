// Static placeholder data for the profile's Testimonials section. No
// review/rating system exists yet — this is demo-only content until verified
// athlete reviews are built for real.

// Dummy aggregate shown in the profile hero — a real implementation would
// derive this from actual submitted reviews, not the featured quotes below.
export const demoRatingSummary = {
  average: 4.8,
  reviewCount: 32,
};

// Dummy total shown in the profile hero, in place of LinkedIn's "N
// connections" — a real implementation would count actual coach-athlete
// relationships once that exists.
export const demoStudentsCoachedCount = 47;

export interface DemoTestimonial {
  id: string;
  name: string;
  sport: string;
  trainedFor: string;
  rating: number;
  quote: string;
}

export const demoTestimonials: DemoTestimonial[] = [
  {
    id: "testimonial-1",
    name: "Ananya Reddy",
    sport: "Badminton",
    trainedFor: "Trained for 8 months",
    rating: 5,
    quote:
      "Coach completely rebuilt my footwork and match temperament. I went from losing in the first round to making the state quarterfinals in one season.",
  },
  {
    id: "testimonial-2",
    name: "Vikram Singh",
    sport: "Badminton",
    trainedFor: "Trained for 1 year",
    rating: 5,
    quote:
      "Extremely patient with beginners but pushes you hard once you're ready. The personalized drills made a huge difference in my consistency.",
  },
  {
    id: "testimonial-3",
    name: "Sanya Kapoor",
    sport: "Badminton",
    trainedFor: "Trained for 4 months",
    rating: 4,
    quote:
      "Great at spotting small technical issues that other coaches missed. Sessions are well structured and never feel repetitive.",
  },
  {
    id: "testimonial-4",
    name: "Rohit Malhotra",
    sport: "Basketball",
    trainedFor: "Trained for 6 months",
    rating: 5,
    quote:
      "My son looks forward to every session. Coach explains the game in a way that's easy to understand and genuinely fun to learn.",
  },
  {
    id: "testimonial-5",
    name: "Devika Nair",
    sport: "Badminton",
    trainedFor: "Trained for 10 months",
    rating: 5,
    quote:
      "Went from a complete beginner to representing my college team. Couldn't have asked for a better coach to start my journey with.",
  },
];
