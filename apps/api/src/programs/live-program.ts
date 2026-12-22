import { NotFoundException } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import type { PrismaService } from "../prisma/prisma.service";
import {
  effectiveValues,
  parseOverrides,
  versionLabel,
} from "../curricula/level-values";

type Db = Prisma.TransactionClient | PrismaService;

/** A coach's published level (what athletes browse and buy). */
export const liveInclude = {
  program: {
    include: {
      sport: { select: { id: true, name: true, slug: true } },
      sportCurriculum: { select: { id: true, name: true, isArchived: true } },
      versions: {
        where: { coachProfileId: null },
        select: { id: true, major: true, minor: true, overrides: true },
      },
    },
  },
  currentVersion: true,
  coachProfile: {
    include: {
      user: { select: { fullName: true, deactivatedAt: true } },
      city: { select: { id: true, name: true } },
      sports: { select: { sportId: true, experienceYears: true } },
    },
  },
} satisfies Prisma.CoachProgramInclude;

export type LiveCoachProgram = Prisma.CoachProgramGetPayload<{
  include: typeof liveInclude;
}>;

/** Where-clause for "published, released, not archived, coach still active". */
export const liveWhere: Prisma.CoachProgramWhereInput = {
  publishedAt: { not: null },
  program: {
    releaseStatus: "RELEASED",
    isActive: true,
    sportCurriculumId: { not: null },
    sportCurriculum: { isArchived: false },
  },
  coachProfile: { user: { deactivatedAt: null } },
};

export interface SellableValues {
  priceMinor: number;
  adminPriceMinor: number | null;
  currency: string;
  durationWeeks: number;
  sessionsPerWeek: number;
  /** Booking length of one session, in minutes (the lower end of a range). */
  sessionMinutes: number;
  sessionMinutesText: string | null;
  totalSessions: number;
  version: string;
}

/**
 * What an athlete gets and pays for one coach's version of a level. Returns
 * null when it can't be sold yet (no price or cycle length).
 *
 * Where the admin gave a RANGE of sessions per week ("2-3"), the athlete may
 * book up to the top of the range each week, and the total is weeks x that.
 */
export function sellableValues(live: LiveCoachProgram): SellableValues | null {
  const master = live.program.versions[0];
  const version = live.currentVersion ?? master;
  if (!version) return null;
  const values = effectiveValues(
    live.program,
    parseOverrides(version.overrides),
  );
  if (values.priceMinor == null || values.durationWeeks == null) return null;
  const perWeek = values.sessionsPerWeek.max ?? values.sessionsPerWeek.min;
  if (perWeek == null) return null;
  return {
    priceMinor: values.priceMinor,
    adminPriceMinor: values.adminPriceMinor,
    currency: live.program.currency,
    durationWeeks: values.durationWeeks,
    sessionsPerWeek: perWeek,
    sessionMinutes: values.sessionMinutes.min ?? 60,
    sessionMinutesText: values.sessionMinutes.text,
    totalSessions: values.durationWeeks * perWeek,
    version: versionLabel(version),
  };
}

/** One live coach program by its id, or a 404. */
export async function requireLive(
  db: Db,
  coachProgramId: string,
): Promise<LiveCoachProgram> {
  const live = await db.coachProgram.findFirst({
    where: { id: coachProgramId, ...liveWhere },
    include: liveInclude,
  });
  if (!live) throw new NotFoundException("Program not found");
  return live;
}

/** The hidden skill container of a level: its stage id and skills. */
export async function backingStageId(db: Db, programId: string) {
  const link = await db.programCurriculum.findFirst({
    where: { programId },
    orderBy: { sortOrder: "asc" },
    select: { curriculumId: true },
  });
  return link?.curriculumId ?? null;
}
