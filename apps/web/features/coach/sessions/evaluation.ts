// Evaluation-session domain model for the coach "My Sessions" feature.
// Purely client-side today — see docs/evaluation-sessions-plan.md for the
// real data model this stands in for. The calendar events themselves come
// from mocks/sessions.ts until that backend exists.

export type EvaluationLevel = "Beginner" | "Intermediate" | "Advanced";

// The coach's final verdict on a completed evaluation — a superset of the
// level the athlete originally booked (a session can be booked as a
// "Beginner evaluation" but the coach may assess the athlete as capable of
// more, up to Professional).
export type AssessedLevel = "Beginner" | "Intermediate" | "Advanced" | "Professional";

export const assessedLevels: AssessedLevel[] = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "Professional",
];

export type SessionStatus = "upcoming" | "completed" | "no-show";

export interface SkillScore {
  skill: string;
  score: number; // 1-5
}

export interface EvaluationResult {
  skillScores: SkillScore[];
  cumulativeScore: number; // average of skillScores, out of 5
  level: AssessedLevel;
  passed: boolean;
  coachNotes?: string;
}

/** A booked evaluation session as rendered on the coach's calendar. */
export interface EvaluationEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  athleteName: string;
  sport: string;
  venue: string;
  level: EvaluationLevel;
  focus: string;
  notes?: string;
  status: SessionStatus;
  evaluation?: EvaluationResult;
}

// Standing in for the future "coach builds their own evaluation skill sets"
// feature (a separate, later piece of work) — for now every sport has a
// fixed skill checklist a coach scores 1-5 during an evaluation.
export const sportSkills: Record<string, string[]> = {
  Badminton: ["Footwork", "Smash power", "Serve accuracy", "Net play", "Court awareness", "Stamina"],
  Tennis: ["Forehand", "Backhand", "Serve", "Volley", "Movement", "Match tactics"],
  Basketball: ["Ball handling", "Shooting form", "Defense", "Court vision", "Athleticism"],
  Swimming: ["Stroke technique", "Breathing", "Turns & starts", "Endurance", "Speed"],
  "Table Tennis": ["Grip & stance", "Spin control", "Footwork", "Serve variation", "Reflexes"],
};

const genericSkills = ["Technique", "Fitness", "Game sense", "Discipline", "Potential"];

export function getSkillsForSport(sport: string): string[] {
  return sportSkills[sport] ?? genericSkills;
}

export function computeCumulativeScore(skillScores: SkillScore[]): number {
  if (skillScores.length === 0) return 0;
  const total = skillScores.reduce((sum, entry) => sum + entry.score, 0);
  return Math.round((total / skillScores.length) * 10) / 10;
}
