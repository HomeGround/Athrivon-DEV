import type { Prisma, ProgramReleaseStatus } from "@prisma/client";

/**
 * What a coach's own version of a level changes compared with the admin's
 * level. Only fields that differ are present (see ProgramVersion).
 */
export interface VersionOverrides {
  priceMinor?: number;
  sessionMinutes?: number;
  sessionsPerWeek?: number;
  skillTargets?: Record<string, string>;
}

/** Reads the stored JSON defensively — anything unexpected is ignored. */
export function parseOverrides(
  value: Prisma.JsonValue | null | undefined,
): VersionOverrides {
  const result: VersionOverrides = {};
  if (!value || typeof value !== "object" || Array.isArray(value))
    return result;
  const raw = value as Record<string, unknown>;
  if (Number.isInteger(raw.priceMinor))
    result.priceMinor = raw.priceMinor as number;
  if (Number.isInteger(raw.sessionMinutes))
    result.sessionMinutes = raw.sessionMinutes as number;
  if (Number.isInteger(raw.sessionsPerWeek))
    result.sessionsPerWeek = raw.sessionsPerWeek as number;
  if (
    raw.skillTargets &&
    typeof raw.skillTargets === "object" &&
    !Array.isArray(raw.skillTargets)
  ) {
    const targets: Record<string, string> = {};
    for (const [skillId, target] of Object.entries(
      raw.skillTargets as Record<string, unknown>,
    )) {
      if (typeof target === "string") targets[skillId] = target;
    }
    result.skillTargets = targets;
  }
  return result;
}

export const versionLabel = (version: { major: number; minor: number }) =>
  `v${version.major}.${version.minor}`;

/** "2–3", "45", or null when not set. */
export function formatRange(
  min: number | null,
  max: number | null,
): string | null {
  if (min == null || max == null) return null;
  return min === max ? String(min) : `${min}–${max}`;
}

export interface LevelValues {
  priceMinor: number | null;
  durationWeeks: number | null;
  sessionsPerWeekMin: number | null;
  sessionsPerWeekMax: number | null;
  sessionMinutesMin: number | null;
  sessionMinutesMax: number | null;
}

/** The level as one coach sees it: the admin's values with that coach's approved overrides applied. */
export function effectiveValues(
  level: LevelValues,
  overrides: VersionOverrides,
) {
  const sessionsPerWeek =
    overrides.sessionsPerWeek != null
      ? { min: overrides.sessionsPerWeek, max: overrides.sessionsPerWeek }
      : { min: level.sessionsPerWeekMin, max: level.sessionsPerWeekMax };
  const sessionMinutes =
    overrides.sessionMinutes != null
      ? { min: overrides.sessionMinutes, max: overrides.sessionMinutes }
      : { min: level.sessionMinutesMin, max: level.sessionMinutesMax };
  return {
    priceMinor: overrides.priceMinor ?? level.priceMinor,
    adminPriceMinor: level.priceMinor,
    durationWeeks: level.durationWeeks,
    sessionsPerWeek: {
      ...sessionsPerWeek,
      text: formatRange(sessionsPerWeek.min, sessionsPerWeek.max),
    },
    sessionMinutes: {
      ...sessionMinutes,
      text: formatRange(sessionMinutes.min, sessionMinutes.max),
    },
  };
}

export type LevelStatus = "DRAFT" | "RELEASED" | "LIVE";

/** LIVE = released and at least one assigned coach has published it. */
export function levelStatus(
  releaseStatus: ProgramReleaseStatus,
  coaches: { publishedAt: Date | null }[],
): LevelStatus {
  if (releaseStatus === "DRAFT") return "DRAFT";
  return coaches.some((coach) => coach.publishedAt) ? "LIVE" : "RELEASED";
}
