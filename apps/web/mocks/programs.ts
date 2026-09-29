// Static placeholder data for the coach dashboard's "Programs Associated"
// section (/dashboard/profile). No programs backend exists yet — same
// mock-data stand-in pattern as mocks/venues.ts, until a real programs model
// is built.

export interface DemoProgram {
  id: string;
  name: string;
  sport: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  durationWeeks: number;
  daysPerWeek: number;
  description: string;
}

export const demoPrograms: DemoProgram[] = [
  {
    id: "program-1",
    name: "Badminton Fundamentals",
    sport: "Badminton",
    level: "Beginner",
    durationWeeks: 6,
    daysPerWeek: 3,
    description: "Grip, footwork, and basic strokes for first-time players.",
  },
  {
    id: "program-2",
    name: "Badminton Smash and Theory",
    sport: "Badminton",
    level: "Intermediate",
    durationWeeks: 8,
    daysPerWeek: 2,
    description: "Power hitting, smash technique, and match strategy.",
  },
  {
    id: "program-3",
    name: "Learn to Swim Basics",
    sport: "Swimming",
    level: "Beginner",
    durationWeeks: 4,
    daysPerWeek: 2,
    description: "Water confidence, floating, and basic strokes for absolute beginners.",
  },
];
