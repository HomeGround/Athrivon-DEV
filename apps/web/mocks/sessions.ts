// Static seed data for the "My Sessions" demo page. Purely client-side —
// nothing here is persisted. See docs/evaluation-sessions-plan.md for the
// real data model this stands in for.

import {
  computeCumulativeScore,
  type EvaluationEvent,
  type EvaluationLevel,
  type EvaluationResult,
  type SessionStatus,
} from "@/features/coach/sessions/evaluation";
import { weekDays, type BlockedSlot } from "@/features/coach/sessions/availability";

// Blocked by default on every day, 10:00 AM through 3:00 PM inclusive —
// coaches can still click any of these cells to reopen them if they're free
// to coach. (Whether this default lives in code or the DB is an open
// decision, deferred to the evaluation-sessions schema work.)
const defaultBlockedHours = [10, 11, 12, 13, 14, 15];

export const initialBlockedSlots: BlockedSlot[] = weekDays.flatMap((_, day) =>
  defaultBlockedHours.map((hour) => ({ id: `blocked-${day}-${hour}`, day, hour }))
);

// Demo booked evaluation sessions for the calendar view. Computed relative
// to "now" (rather than fixed dates) so the demo always reads as genuinely
// upcoming, whenever it's viewed.

function atHour(daysFromNow: number, hour: number) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, 0, 0, 0);
  return date;
}

interface DemoBooking {
  daysFromNow: number;
  hour: number;
  athleteName: string;
  sport: string;
  venue: string;
  level: EvaluationLevel;
  focus: string;
  notes?: string;
  status?: SessionStatus;
  evaluation?: EvaluationResult;
}

const demoBookings: DemoBooking[] = [
  {
    daysFromNow: -3,
    hour: 14,
    athleteName: "Meera Krishnan",
    sport: "Badminton",
    venue: "Ace Sports Arena, Gachibowli",
    level: "Intermediate",
    focus: "Smash technique & footwork",
    status: "completed",
    evaluation: {
      skillScores: [
        { skill: "Footwork", score: 4 },
        { skill: "Smash power", score: 3 },
        { skill: "Serve accuracy", score: 4 },
        { skill: "Net play", score: 3 },
        { skill: "Court awareness", score: 4 },
        { skill: "Stamina", score: 5 },
      ],
      cumulativeScore: computeCumulativeScore([
        { skill: "Footwork", score: 4 },
        { skill: "Smash power", score: 3 },
        { skill: "Serve accuracy", score: 4 },
        { skill: "Net play", score: 3 },
        { skill: "Court awareness", score: 4 },
        { skill: "Stamina", score: 5 },
      ]),
      level: "Intermediate",
      passed: true,
      coachNotes: "Solid all-round game — ready to work on advanced net play next.",
    },
  },
  {
    daysFromNow: -1,
    hour: 11,
    athleteName: "Farhan Ali",
    sport: "Basketball",
    venue: "Prime Basketball Court, Manikonda",
    level: "Beginner",
    focus: "Ball handling basics",
    status: "no-show",
  },
  {
    daysFromNow: 0,
    hour: 15,
    athleteName: "Test Session",
    sport: "Badminton",
    venue: "Ace Sports Arena, Gachibowli",
    level: "Intermediate",
    focus: "Footwork & court coverage",
  },
  {
    daysFromNow: 1,
    hour: 17,
    athleteName: "Arjun Mehta",
    sport: "Badminton",
    venue: "Ace Sports Arena, Gachibowli",
    level: "Intermediate",
    focus: "Smash technique & footwork",
    notes: "Athlete asked for specific feedback on smash power.",
  },
  {
    daysFromNow: 2,
    hour: 10,
    athleteName: "Priya Sharma",
    sport: "Tennis",
    venue: "Riverside Racquet Club, Banjara Hills",
    level: "Beginner",
    focus: "Serve fundamentals",
  },
  {
    daysFromNow: 3,
    hour: 18,
    athleteName: "Vikram Nair",
    sport: "Basketball",
    venue: "Prime Basketball Court, Manikonda",
    level: "Advanced",
    focus: "Defensive positioning",
    notes: "First session back after injury — avoid heavy lateral drills.",
  },
  {
    daysFromNow: 4,
    hour: 9,
    athleteName: "Ritu Malhotra",
    sport: "Swimming",
    venue: "Horizon Aquatic Center, Nallagandla",
    level: "Intermediate",
    focus: "Freestyle stroke efficiency",
  },
  {
    daysFromNow: 5,
    hour: 16,
    athleteName: "Kabir Singh",
    sport: "Badminton",
    venue: "SmashPoint Academy, Madhapur",
    level: "Beginner",
    focus: "Grip & basic strokes",
  },
  {
    daysFromNow: 8,
    hour: 11,
    athleteName: "Ananya Iyer",
    sport: "Table Tennis",
    venue: "Crown Table Tennis Club, Ameerpet",
    level: "Advanced",
    focus: "Spin serve variations",
  },
  {
    daysFromNow: 9,
    hour: 17,
    athleteName: "Rahul Gupta",
    sport: "Badminton",
    venue: "Victory Badminton Center, Miyapur",
    level: "Intermediate",
    focus: "Net play & drop shots",
  },
  {
    daysFromNow: 12,
    hour: 10,
    athleteName: "Sanjana Pillai",
    sport: "Basketball",
    venue: "Elite Fitness Court, Jubilee Hills",
    level: "Beginner",
    focus: "Ball handling basics",
  },
];

export function getMockEvaluationEvents(): EvaluationEvent[] {
  return demoBookings.map((booking, index) => ({
    id: `event-${index}`,
    title: booking.athleteName,
    start: atHour(booking.daysFromNow, booking.hour),
    end: atHour(booking.daysFromNow, booking.hour + 1),
    athleteName: booking.athleteName,
    sport: booking.sport,
    venue: booking.venue,
    level: booking.level,
    focus: booking.focus,
    notes: booking.notes,
    status: booking.status ?? "upcoming",
    evaluation: booking.evaluation,
  }));
}
