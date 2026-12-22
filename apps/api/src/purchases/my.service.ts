import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  addDays,
  DAY_MS,
  isIsoDate,
  istDate,
  istDayStart,
  weekStartOf,
} from "../common/ist";
import { ProgramsService } from "../programs/programs.service";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import type { UserWithProfiles } from "../users/users.service";
import { buildCalendar } from "./calendar";
import { LIVE_SESSION_STATUSES } from "./constants";
import { SessionsService } from "./sessions.service";

const WEEKDAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

/** The signed-in person's programs, calendar, training home and payments. */
@Injectable()
export class MyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionsService,
    private readonly programs: ProgramsService,
    private readonly storage: StorageService,
  ) {}

  /** The athlete profiles the account owns (itself, or a parent's children). */
  private athleteIds(user: UserWithProfiles, only?: string): string[] {
    const mine = user.athleteProfiles.map((p) => p.id);
    if (only) {
      if (!mine.includes(only))
        throw new NotFoundException("Athlete not found");
      return [only];
    }
    return mine;
  }

  // ----------------------------------------------------------------------
  // Programs
  // ----------------------------------------------------------------------

  async programsList(
    user: UserWithProfiles,
    status?: "PENDING_PAYMENT" | "ACTIVE" | "COMPLETED" | "CANCELLED",
  ) {
    const purchases = await this.prisma.programPurchase.findMany({
      where: {
        purchasedByUserId: user.id,
        status: status ?? { not: "CANCELLED" },
      },
      orderBy: { createdAt: "desc" },
      include: {
        program: {
          select: {
            id: true,
            name: true,
            tier: true,
            sport: { select: { id: true, name: true } },
          },
        },
        coachProfile: {
          select: {
            id: true,
            avatarPath: true,
            user: { select: { fullName: true } },
          },
        },
        athleteProfile: { select: { id: true, fullName: true } },
      },
    });
    if (purchases.length === 0) return [];

    const sessions = await this.prisma.trainingSession.findMany({
      where: { purchaseId: { in: purchases.map((p) => p.id) } },
      select: { id: true, purchaseId: true, status: true, startAt: true },
      orderBy: { startAt: "asc" },
    });
    const now = new Date();
    return purchases.map((purchase) => {
      const mine = sessions.filter((s) => s.purchaseId === purchase.id);
      const live = mine.filter((s) =>
        (LIVE_SESSION_STATUSES as readonly string[]).includes(s.status),
      );
      const completed = live.filter((s) => s.status === "COMPLETED").length;
      const next = live.find((s) => s.status === "BOOKED" && s.startAt >= now);
      const first = live[0];
      const weekNumber = first
        ? Math.min(
            purchase.totalWeeks,
            Math.floor(
              (istDayStart(istDate(now)).getTime() -
                istDayStart(istDate(first.startAt)).getTime()) /
                (7 * DAY_MS),
            ) + 1,
          )
        : null;
      return {
        id: purchase.id,
        status: purchase.status,
        program: purchase.program,
        coach: {
          id: purchase.coachProfile.id,
          name: purchase.coachProfile.user.fullName,
          avatarUrl: this.storage.buildPublicUrl(
            purchase.coachProfile.avatarPath,
          ),
        },
        athlete: purchase.athleteProfile,
        totalSessions: purchase.totalSessions,
        totalWeeks: purchase.totalWeeks,
        sessionsBooked: live.length,
        sessionsCompleted: completed,
        sessionsLeftToBook:
          purchase.status === "ACTIVE"
            ? Math.max(0, purchase.totalSessions - live.length)
            : 0,
        weekNumber: weekNumber && weekNumber < 1 ? 1 : weekNumber,
        nextSessionAt: next?.startAt ?? null,
        expiresAt: purchase.expiresAt,
      };
    });
  }

  // ----------------------------------------------------------------------
  // Schedule
  // ----------------------------------------------------------------------

  async schedule(
    user: UserWithProfiles,
    query: { athleteProfileId?: string; from?: string; to?: string },
  ) {
    const ids = this.athleteIds(user, query.athleteProfileId);
    const from = query.from ?? istDate(new Date());
    const to = query.to ?? addDays(from, 13);
    if (!isIsoDate(from) || !isIsoDate(to) || to < from) {
      throw new BadRequestException("from and to must be dates, from <= to");
    }
    if (
      Math.round(
        (istDayStart(to).getTime() - istDayStart(from).getTime()) / DAY_MS,
      ) > 92
    ) {
      throw new BadRequestException("Ask for at most about 3 months at a time");
    }

    const rows = await this.prisma.trainingSession.findMany({
      where: {
        athleteProfileId: { in: ids },
        status: { in: [...LIVE_SESSION_STATUSES] },
        startAt: {
          gte: istDayStart(from),
          lt: istDayStart(addDays(to, 1)),
        },
      },
      select: { id: true },
      orderBy: { startAt: "asc" },
    });
    const items = await this.sessions.present(rows);
    const days: { date: string; sessionCount: number }[] = [];
    for (let date = from; date <= to; date = addDays(date, 1)) {
      days.push({
        date,
        sessionCount: items.filter((i) => i.date === date).length,
      });
    }
    return {
      from,
      to,
      athletes: user.athleteProfiles.map((p) => ({
        id: p.id,
        name: p.fullName,
      })),
      days,
      items,
    };
  }

  // ----------------------------------------------------------------------
  // "My training" home
  // ----------------------------------------------------------------------

  async training(
    user: UserWithProfiles,
    query: { date?: string; athleteProfileId?: string },
  ) {
    const ids = this.athleteIds(user, query.athleteProfileId);
    const date = query.date ?? istDate(new Date());
    if (!isIsoDate(date))
      throw new BadRequestException("date must be YYYY-MM-DD");
    const weekStart = weekStartOf(date);

    const weekRows = await this.prisma.trainingSession.findMany({
      where: {
        athleteProfileId: { in: ids },
        status: { in: [...LIVE_SESSION_STATUSES] },
        startAt: {
          gte: istDayStart(weekStart),
          lt: istDayStart(addDays(weekStart, 7)),
        },
      },
      select: { id: true, startAt: true },
    });
    const week = Array.from({ length: 7 }, (_, i) => {
      const day = addDays(weekStart, i);
      return {
        date: day,
        letter: WEEKDAY_LETTERS[i],
        sessionCount: weekRows.filter((r) => istDate(r.startAt) === day).length,
      };
    });

    // The card on top: that day's session, else the next one coming up.
    const dayStart = istDayStart(date);
    const onDay = await this.prisma.trainingSession.findFirst({
      where: {
        athleteProfileId: { in: ids },
        status: { in: ["BOOKED", "COMPLETED"] },
        startAt: { gte: dayStart, lt: istDayStart(addDays(date, 1)) },
      },
      orderBy: { startAt: "asc" },
      select: { id: true },
    });
    const upcoming = onDay
      ? null
      : await this.prisma.trainingSession.findFirst({
          where: {
            athleteProfileId: { in: ids },
            status: "BOOKED",
            startAt: { gte: new Date() },
          },
          orderBy: { startAt: "asc" },
          select: { id: true },
        });
    const cardRow = onDay ?? upcoming;
    const [card] = cardRow ? await this.sessions.present([cardRow]) : [];
    const cardDone = card?.purchaseId
      ? await this.prisma.trainingSession.count({
          where: { purchaseId: card.purchaseId, status: "COMPLETED" },
        })
      : 0;

    const [completed, noShows, saved] = await Promise.all([
      this.prisma.trainingSession.count({
        where: { athleteProfileId: { in: ids }, status: "COMPLETED" },
      }),
      this.prisma.trainingSession.count({
        where: { athleteProfileId: { in: ids }, status: "NO_SHOW" },
      }),
      this.programs.listSaved(user),
    ]);

    return {
      date,
      week,
      card: card
        ? {
            session: card,
            isToday: card.date === istDate(new Date()),
            sessionsDone: cardDone,
          }
        : null,
      stats: {
        sessionsDone: completed,
        attendancePercent:
          completed + noShows > 0
            ? Math.round((completed / (completed + noShows)) * 100)
            : null,
        // Drill tracking is not built yet.
        drillsDone: null as number | null,
      },
      saved,
    };
  }

  // ----------------------------------------------------------------------
  // Payments & receipts
  // ----------------------------------------------------------------------

  async payments(user: UserWithProfiles) {
    const rows = await this.prisma.payment.findMany({
      where: { purchase: { purchasedByUserId: user.id } },
      orderBy: { createdAt: "desc" },
      include: {
        purchase: {
          select: {
            id: true,
            program: { select: { name: true } },
            athleteProfile: { select: { fullName: true } },
          },
        },
      },
    });
    return rows.map((row) => ({
      id: row.id,
      purchaseId: row.purchase.id,
      programName: row.purchase.program.name,
      athleteName: row.purchase.athleteProfile.fullName,
      amountMinor: row.amountMinor,
      currency: row.currency,
      status: row.status,
      method: row.method,
      paidAt: row.paidAt,
      reference: row.providerPaymentId,
      createdAt: row.createdAt,
    }));
  }

  // ----------------------------------------------------------------------
  // Calendar file
  // ----------------------------------------------------------------------

  async calendar(user: UserWithProfiles, purchaseId: string): Promise<string> {
    const owned = await this.prisma.programPurchase.findFirst({
      where: { id: purchaseId, purchasedByUserId: user.id },
      select: { id: true },
    });
    if (!owned) throw new NotFoundException("Purchase not found");
    const rows = await this.prisma.trainingSession.findMany({
      where: { purchaseId, status: { in: ["BOOKED", "COMPLETED"] } },
      select: { id: true },
      orderBy: { startAt: "asc" },
    });
    const items = await this.sessions.present(rows);
    return buildCalendar(
      items.map((item) => ({
        id: item.id,
        startAt: item.startAt,
        endAt: item.endAt,
        title: `${item.program?.name ?? "Training"}${
          item.sessionNumber ? ` · Session ${item.sessionNumber}` : ""
        }${item.totalSessions ? ` of ${item.totalSessions}` : ""}`,
        location: [item.venue.name, item.venue.area, item.facility.label]
          .filter(Boolean)
          .join(", "),
        description: `Coach ${item.coach.name} · ${item.athlete.fullName}`,
      })),
    );
  }
}
