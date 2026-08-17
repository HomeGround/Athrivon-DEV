// Weekly availability grid definition for the coach "My Sessions" feature.
//
// Every slot is bookable ("Available") by default. Coaches only ever mark
// the exceptions — the hours they're NOT free — rather than opting in to
// each bookable hour individually.

export const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

// 6:00 through 21:00, one row per hour — matches the evaluation-sessions
// plan's fixed 1hr slots.
export const availabilityHours = Array.from({ length: 16 }, (_, i) => 6 + i);

export function formatHour(hour: number) {
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:00 ${period}`;
}

export interface BlockedSlot {
  id: string;
  day: number; // index into weekDays, 0 = Mon
  hour: number;
}
