import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { addDays, isIsoDate, istDayStart, weekStartOf } from "../common/ist";
import {
  liveInclude,
  liveWhere,
  sellableValues,
} from "../programs/live-program";
import { PrismaService } from "../prisma/prisma.service";
import type { UserWithProfiles } from "../users/users.service";
import { LIVE_SESSION_STATUSES } from "../purchases/constants";
import type { AvailabilityWindowDto } from "./availability.dto";

function badRequest(code: string, message: string, extra: object = {}) {
  return new BadRequestException({ statusCode: 400, code, message, ...extra });
}

/**
 * A coach publishes, week by week, the time windows athletes can book from.
 * Athletes only see slots in weeks the coach has published.
 */
@Injectable()
export class CoachAvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  private requireCoach(user: UserWithProfiles): string {
    if (user.role !== "COACH" || !user.coachProfile) {
      throw new ForbiddenException("Coach account required");
    }
    return user.coachProfile.id;
  }

  private weekRange(weekStart: string) {
    if (!isIsoDate(weekStart) || weekStartOf(weekStart) !== weekStart) {
      throw badRequest(
        "NOT_A_MONDAY",
        "weekStart must be a Monday date (YYYY-MM-DD)",
      );
    }
    return {
      start: istDayStart(weekStart),
      end: istDayStart(addDays(weekStart, 7)),
      dateOnly: new Date(`${weekStart}T00:00:00Z`),
    };
  }

  /** The levels this coach has published (the ones athletes can book). */
  async programs(user: UserWithProfiles) {
    const coachProfileId = this.requireCoach(user);
    const rows = await this.prisma.coachProgram.findMany({
      where: { ...liveWhere, coachProfileId },
      include: liveInclude,
      orderBy: { program: { levelNumber: "asc" } },
    });
    return rows.flatMap((row) => {
      const values = sellableValues(row);
      return values
        ? [
            {
              programId: row.programId,
              name: row.program.name,
              sport: row.program.sport,
              sessionMinutes: values.sessionMinutes,
            },
          ]
        : [];
    });
  }

  private async requireProgram(coachProfileId: string, programId: string) {
    const row = await this.prisma.coachProgram.findFirst({
      where: { ...liveWhere, coachProfileId, programId },
      include: liveInclude,
    });
    const values = row && sellableValues(row);
    if (!row || !values) throw new NotFoundException("Program not found");
    return { row, slotMinutes: values.sessionMinutes };
  }

  async getWeek(user: UserWithProfiles, programId: string, weekStart: string) {
    const coachProfileId = this.requireCoach(user);
    const { slotMinutes } = await this.requireProgram(
      coachProfileId,
      programId,
    );
    const range = this.weekRange(weekStart);

    const [week, windows, booked] = await Promise.all([
      this.prisma.coachAvailabilityWeek.findUnique({
        where: {
          coachProfileId_programId_weekStart: {
            coachProfileId,
            programId,
            weekStart: range.dateOnly,
          },
        },
      }),
      this.prisma.coachAvailabilityWindow.findMany({
        where: {
          coachProfileId,
          programId,
          startAt: { gte: range.start, lt: range.end },
        },
        orderBy: { startAt: "asc" },
        select: { startAt: true, endAt: true },
      }),
      this.prisma.trainingSession.findMany({
        where: {
          coachProfileId,
          programId,
          status: { in: [...LIVE_SESSION_STATUSES] },
          startAt: { gte: range.start, lt: range.end },
        },
        orderBy: { startAt: "asc" },
        select: {
          id: true,
          startAt: true,
          endAt: true,
          status: true,
          athleteProfile: { select: { fullName: true } },
        },
      }),
    ]);
    return {
      programId,
      weekStart,
      published: Boolean(week),
      publishedAt: week?.submittedAt ?? null,
      sessionMinutes: slotMinutes,
      windows,
      bookedSessions: booked.map((s) => ({
        id: s.id,
        startAt: s.startAt,
        endAt: s.endAt,
        status: s.status,
        athleteName: s.athleteProfile.fullName,
      })),
    };
  }

  /** Replaces the week's windows and marks the week published. */
  async putWeek(
    user: UserWithProfiles,
    programId: string,
    weekStart: string,
    input: AvailabilityWindowDto[],
  ) {
    const coachProfileId = this.requireCoach(user);
    const { slotMinutes } = await this.requireProgram(
      coachProfileId,
      programId,
    );
    const range = this.weekRange(weekStart);
    if (range.end <= new Date()) {
      throw badRequest("WEEK_IN_PAST", "That week is already over");
    }

    const windows = input
      .map((w) => ({ startAt: new Date(w.startAt), endAt: new Date(w.endAt) }))
      .sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
    const minMs = slotMinutes * 60_000;
    windows.forEach((w, index) => {
      const label = `Window ${index + 1}`;
      if (
        Number.isNaN(w.startAt.getTime()) ||
        Number.isNaN(w.endAt.getTime())
      ) {
        throw badRequest("INVALID_TIME", `${label}: not a valid time`);
      }
      if (w.endAt <= w.startAt) {
        throw badRequest(
          "WINDOW_ORDER",
          `${label}: it must end after it starts`,
        );
      }
      if (w.startAt < range.start || w.endAt > range.end) {
        throw badRequest(
          "WINDOW_OUTSIDE_WEEK",
          `${label}: it must be inside the week starting ${weekStart}`,
        );
      }
      if (w.endAt.getTime() - w.startAt.getTime() < minMs) {
        throw badRequest(
          "WINDOW_TOO_SHORT",
          `${label}: it must fit at least one ${slotMinutes}-minute session`,
        );
      }
      if (w.endAt <= new Date()) {
        throw badRequest("WINDOW_IN_PAST", `${label}: it is already over`);
      }
      const previous = windows[index - 1];
      if (previous && w.startAt < previous.endAt) {
        throw badRequest(
          "WINDOWS_OVERLAP",
          `${label} overlaps the one before it`,
        );
      }
    });

    await this.prisma.runInTransaction(async (tx) => {
      await tx.coachAvailabilityWindow.deleteMany({
        where: {
          coachProfileId,
          programId,
          startAt: { gte: range.start, lt: range.end },
        },
      });
      if (windows.length > 0) {
        await tx.coachAvailabilityWindow.createMany({
          data: windows.map((w) => ({
            coachProfileId,
            programId,
            startAt: w.startAt,
            endAt: w.endAt,
          })),
        });
      }
      await tx.coachAvailabilityWeek.upsert({
        where: {
          coachProfileId_programId_weekStart: {
            coachProfileId,
            programId,
            weekStart: range.dateOnly,
          },
        },
        create: {
          coachProfileId,
          programId,
          weekStart: range.dateOnly,
          submittedByUserId: user.id,
        },
        update: { submittedAt: new Date(), submittedByUserId: user.id },
      });
    });
    return this.getWeek(user, programId, weekStart);
  }

  /** Takes a week back off the market. Already-booked sessions stay. */
  async clearWeek(
    user: UserWithProfiles,
    programId: string,
    weekStart: string,
  ) {
    const coachProfileId = this.requireCoach(user);
    await this.requireProgram(coachProfileId, programId);
    const range = this.weekRange(weekStart);
    await this.prisma.runInTransaction(async (tx) => {
      await tx.coachAvailabilityWindow.deleteMany({
        where: {
          coachProfileId,
          programId,
          startAt: { gte: range.start, lt: range.end },
        },
      });
      await tx.coachAvailabilityWeek.deleteMany({
        where: { coachProfileId, programId, weekStart: range.dateOnly },
      });
    });
    return { programId, weekStart, published: false };
  }
}
