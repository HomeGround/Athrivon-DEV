/**
 * Dates and times for athletes and coaches are India time (IST, UTC+5:30, no
 * daylight saving). Everything is stored as UTC instants; these helpers do the
 * calendar-day maths ("one session per day", "Monday-start weeks").
 */
export const IST_OFFSET_MINUTES = 330;
const IST_OFFSET_MS = IST_OFFSET_MINUTES * 60_000;
export const DAY_MS = 24 * 60 * 60_000;

/** "YYYY-MM-DD" of the India calendar day an instant falls on. */
export function istDate(instant: Date): string {
  return new Date(instant.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** The instant a "YYYY-MM-DD" India day starts. */
export function istDayStart(date: string): Date {
  return new Date(`${date}T00:00:00+05:30`);
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = istDayStart(value);
  return !Number.isNaN(parsed.getTime()) && istDate(parsed) === value;
}

export function addDays(date: string, days: number): string {
  return istDate(new Date(istDayStart(date).getTime() + days * DAY_MS));
}

/** 1 = Monday … 7 = Sunday, for an India calendar day. */
export function isoWeekday(date: string): number {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

/** The Monday on or before an India calendar day. */
export function weekStartOf(date: string): string {
  return addDays(date, -(isoWeekday(date) - 1));
}

/** "HH:mm" of an instant in India time. */
export function istTime(instant: Date): string {
  return new Date(instant.getTime() + IST_OFFSET_MS)
    .toISOString()
    .slice(11, 16);
}

export const WEEKDAY_NAMES = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
] as const;

export function weekdayOf(date: string): (typeof WEEKDAY_NAMES)[number] {
  return WEEKDAY_NAMES[isoWeekday(date) - 1];
}

/** Minutes since midnight for "HH:mm". */
export function minutesOf(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
