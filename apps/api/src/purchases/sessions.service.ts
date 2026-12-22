import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Prisma } from "@prisma/client";
import {
  addDays,
  DAY_MS,
  isIsoDate,
  istDate,
  istDayStart,
  minutesOf,
  istTime,
  weekdayOf,
  weekStartOf,
} from "../common/ist";
import { PrismaService } from "../prisma/prisma.service";
import type { UserWithProfiles } from "../users/users.service";
import {
  LIVE_SESSION_STATUSES,
  SESSION_CANCEL_NOTICE_HOURS_DEFAULT,
} from "./constants";

const MAX_SLOTS_PER_BOOKING = 60;
const MAX_SLOT_RANGE_DAYS = 31;

function conflict(code: string, message: string, extra: object = {}) {
  return new ConflictException({ statusCode: 409, code, message, ...extra });
}
function badRequest(code: string, message: string, extra: object = {}) {
  return new BadRequestException({ statusCode: 400, code, message, ...extra });
}

const sessionInclude = {
  purchase: {
    select: {
      id: true,
      totalSessions: true,
      totalWeeks: true,
      program: {
        select: {
          id: true,
          name: true,
          sport: { select: { id: true, name: true } },
        },
      },
    },
  },
  athleteProfile: { select: { id: true, fullName: true } },
  coachProfile: {
    select: { id: true, user: { select: { fullName: true } } },
  },
  venueProfile: {
    select: {
      id: true,
      user: { select: { fullName: true } },
      community: {
        select: { name: true, neighborhood: { select: { name: true } } },
      },
    },
  },
  facility: { select: { id: true, label: true, locationLabel: true } },
} satisfies Prisma.TrainingSessionInclude;

type SessionWithRelations = Prisma.TrainingSessionGetPayload<{
  include: typeof sessionInclude;
}>;

interface Interval {
  start: Date;
  end: Date;
}
const overlaps = (a: Interval, b: Interval) =>
  a.start < b.end && b.start < a.end;

// ---------------------------------------------------------------------------

type Facility = Prisma.VenueSportFacilityGetPayload<{
  include: { availability: true };
}>;

interface BookingContext {
  purchase: {
    id: string;
    programId: string;
    coachProfileId: string;
    athleteProfileId: string;
    totalSessions: number;
    totalWeeks: number;
  };
  enrollmentId: string;
  perWeek: number;
  slotMs: number;
  venueProfileId: string;
  facilities: Facility[];
}

interface Evidence {
  windows: { startAt: Date; endAt: Date }[];
  publishedWeeks: Set<string>;
  busy: {
    id: string;
    start: Date;
    end: Date;
    coachProfileId: string;
    athleteProfileId: string;
    facilityId: string;
  }[];
}

type SlotCheck =
  { ok: true; facilityId: string } | { ok: false; reason: string };

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get cancelNoticeMs(): number {
    const hours = Number(
      this.config.get<string>("SESSION_CANCEL_NOTICE_HOURS") ||
        SESSION_CANCEL_NOTICE_HOURS_DEFAULT,
    );
    return (Number.isFinite(hours) && hours >= 0 ? hours : 24) * 3_600_000;
  }

  // ======================================================================
  // What the athlete sees: open slots
  // ======================================================================

  async slots(
    user: UserWithProfiles,
    purchaseId: string,
    from: string,
    to: string,
  ) {
    if (!isIsoDate(from) || !isIsoDate(to) || to < from) {
      throw badRequest(
        "INVALID_RANGE",
        "from and to must be dates (YYYY-MM-DD), from on or before to",
      );
    }
    const days = Math.round(
      (istDayStart(to).getTime() - istDayStart(from).getTime()) / DAY_MS,
    );
    if (days >= MAX_SLOT_RANGE_DAYS) {
      throw badRequest(
        "RANGE_TOO_LONG",
        `Ask for at most ${MAX_SLOT_RANGE_DAYS} days at a time`,
      );
    }

    const ctx = await this.context(user, purchaseId);
    const rangeStart = istDayStart(from);
    const rangeEnd = istDayStart(addDays(to, 1));
    const evidence = await this.evidence(ctx, rangeStart, rangeEnd);
    const existing = await this.liveSessionsOf(ctx.purchase.id);
    const takenDays = new Set(existing.map((s) => istDate(s.startAt)));
    const now = new Date();

    const byDay = new Map<string, Interval[]>();
    for (const window of evidence.windows) {
      for (
        let start = window.startAt.getTime();
        start + ctx.slotMs <= window.endAt.getTime();
        start += ctx.slotMs
      ) {
        const slot = {
          start: new Date(start),
          end: new Date(start + ctx.slotMs),
        };
        if (slot.end <= rangeStart || slot.start >= rangeEnd) continue;
        if (!this.check(ctx, evidence, slot.start, [], now).ok) continue;
        const day = istDate(slot.start);
        byDay.set(day, [...(byDay.get(day) ?? []), slot]);
      }
    }

    const result = [];
    for (let i = 0; i <= days; i += 1) {
      const date = addDays(from, i);
      result.push({
        date,
        hasSession: takenDays.has(date),
        slots: (byDay.get(date) ?? [])
          .sort((a, b) => a.start.getTime() - b.start.getTime())
          .map((slot) => ({ startAt: slot.start, endAt: slot.end })),
      });
    }

    const booked = existing.length;
    return {
      purchaseId: ctx.purchase.id,
      sessionMinutes: ctx.slotMs / 60_000,
      rules: {
        totalSessions: ctx.purchase.totalSessions,
        sessionsPerWeek: ctx.perWeek,
        programWeeks: ctx.purchase.totalWeeks,
        onePerDay: true,
      },
      sessionsBooked: booked,
      sessionsLeftToBook: Math.max(0, ctx.purchase.totalSessions - booked),
      days: result,
    };
  }

  // ======================================================================
  // Book
  // ======================================================================

  /** Books several sessions at once, all or nothing. */
  async book(
    user: UserWithProfiles,
    purchaseId: string,
    slotInputs: { startAt: string }[],
  ) {
    if (slotInputs.length === 0) {
      throw badRequest("NO_SLOTS", "Pick at least one session time");
    }
    if (slotInputs.length > MAX_SLOTS_PER_BOOKING) {
      throw badRequest(
        "TOO_MANY_SLOTS",
        `Book at most ${MAX_SLOTS_PER_BOOKING} sessions at a time`,
      );
    }
    const starts = slotInputs
      .map((slot) => new Date(slot.startAt))
      .sort((a, b) => a.getTime() - b.getTime());

    const ctx = await this.context(user, purchaseId);
    const plans = await this.plan(ctx, starts);

    const created = await this.createSessions(ctx, plans, user.id, undefined);
    const sessions = await this.present(created);
    const booked = (await this.liveSessionsOf(ctx.purchase.id)).length;
    return {
      booked: sessions,
      sessionsBooked: booked,
      sessionsLeftToBook: Math.max(0, ctx.purchase.totalSessions - booked),
    };
  }

  // ======================================================================
  // Cancel and reschedule
  // ======================================================================

  async cancel(user: UserWithProfiles, sessionId: string, reason?: string) {
    const session = await this.requireOwnedBooked(user, sessionId);
    this.assertNotice(session.startAt);
    await this.prisma.trainingSession.update({
      where: { id: session.id },
      data: {
        status: "CANCELLED_BY_ATHLETE",
        cancelledAt: new Date(),
        cancelledByUserId: user.id,
        cancelReason: reason || null,
      },
    });
    const left = session.purchaseId
      ? await this.leftToBook(session.purchaseId)
      : null;
    return {
      id: session.id,
      status: "CANCELLED_BY_ATHLETE",
      sessionsLeftToBook: left,
    };
  }

  async reschedule(user: UserWithProfiles, sessionId: string, startAt: string) {
    const session = await this.requireOwnedBooked(user, sessionId);
    if (!session.purchaseId) {
      throw badRequest("NOT_A_PROGRAM_SESSION", "This session can't be moved");
    }
    this.assertNotice(session.startAt);

    const ctx = await this.context(user, session.purchaseId);
    const plans = await this.plan(ctx, [new Date(startAt)], session.id);
    const [created] = await this.createSessions(
      ctx,
      plans,
      user.id,
      session.id,
    );
    const [presented] = await this.present([created]);
    return { oldSessionId: session.id, session: presented };
  }

  // ======================================================================
  // Presenting sessions (shared with the "My ..." screens)
  // ======================================================================

  /**
   * Adds the numbers the screens show: "Session 5 of 24", "Week 2 of 8".
   * Numbering counts the purchase's live sessions in time order.
   */
  async present(sessions: { id: string }[]) {
    if (sessions.length === 0) return [];
    const rows = await this.prisma.trainingSession.findMany({
      where: { id: { in: sessions.map((s) => s.id) } },
      include: sessionInclude,
      orderBy: { startAt: "asc" },
    });
    const purchaseIds = [
      ...new Set(rows.flatMap((r) => (r.purchaseId ? [r.purchaseId] : []))),
    ];
    const live = await this.prisma.trainingSession.findMany({
      where: {
        purchaseId: { in: purchaseIds },
        status: { in: [...LIVE_SESSION_STATUSES] },
      },
      select: { id: true, purchaseId: true, startAt: true },
      orderBy: { startAt: "asc" },
    });
    const order = new Map<string, { number: number; firstDay: string }>();
    const perPurchase = new Map<string, number>();
    const firstDay = new Map<string, string>();
    for (const s of live) {
      const n = (perPurchase.get(s.purchaseId as string) ?? 0) + 1;
      perPurchase.set(s.purchaseId as string, n);
      if (!firstDay.has(s.purchaseId as string)) {
        firstDay.set(s.purchaseId as string, istDate(s.startAt));
      }
      order.set(s.id, {
        number: n,
        firstDay: firstDay.get(s.purchaseId as string) as string,
      });
    }
    return rows.map((row) => this.view(row, order.get(row.id)));
  }

  private view(
    row: SessionWithRelations,
    numbering?: { number: number; firstDay: string },
  ) {
    const totalWeeks = row.purchase?.totalWeeks ?? null;
    const weekNumber = numbering
      ? Math.min(
          totalWeeks ?? Number.MAX_SAFE_INTEGER,
          Math.floor(
            (istDayStart(istDate(row.startAt)).getTime() -
              istDayStart(numbering.firstDay).getTime()) /
              (7 * DAY_MS),
          ) + 1,
        )
      : null;
    return {
      id: row.id,
      kind: row.kind,
      status: row.status,
      startAt: row.startAt,
      endAt: row.endAt,
      date: istDate(row.startAt),
      time: istTime(row.startAt),
      purchaseId: row.purchaseId,
      program: row.purchase
        ? {
            id: row.purchase.program.id,
            name: row.purchase.program.name,
            sport: row.purchase.program.sport,
          }
        : null,
      sessionNumber: numbering?.number ?? null,
      totalSessions: row.purchase?.totalSessions ?? null,
      weekNumber,
      totalWeeks,
      // Session plans are not built yet.
      planTitle: null as string | null,
      athlete: row.athleteProfile,
      coach: {
        id: row.coachProfile.id,
        name: row.coachProfile.user.fullName,
      },
      venue: {
        id: row.venueProfile.id,
        name: row.venueProfile.user.fullName,
        area: row.venueProfile.community?.neighborhood.name ?? null,
        community: row.venueProfile.community?.name ?? null,
      },
      facility: row.facility,
      canCancel:
        row.status === "BOOKED" &&
        row.startAt.getTime() - Date.now() >= this.cancelNoticeMs,
    };
  }

  // ======================================================================
  // Rules
  // ======================================================================

  /**
   * Checks every rule for the requested start times and returns where each
   * session goes. Throws (409/400, with a code) when anything is off, and
   * nothing is booked.
   */
  private async plan(
    ctx: BookingContext,
    starts: Date[],
    excludeSessionId?: string,
  ) {
    const now = new Date();
    const slot = ctx.slotMs;

    if (starts.some((s) => Number.isNaN(s.getTime()))) {
      throw badRequest("INVALID_TIME", "A start time isn't a valid date");
    }
    if (new Set(starts.map((s) => s.getTime())).size !== starts.length) {
      throw badRequest("DUPLICATE_SLOT", "The same time was listed twice");
    }
    const past = starts.filter((s) => s <= now);
    if (past.length) {
      throw badRequest("SLOT_IN_PAST", "Sessions must be in the future", {
        slots: past.map((s) => s.toISOString()),
      });
    }

    // One per day (within the request, and against what's already booked).
    const newDays = starts.map((s) => istDate(s));
    const repeated = newDays.filter((d, i) => newDays.indexOf(d) !== i);
    if (repeated.length) {
      throw badRequest(
        "ONE_SESSION_PER_DAY",
        "Only one session can be booked per day",
        { dates: [...new Set(repeated)] },
      );
    }
    const existing = (await this.liveSessionsOf(ctx.purchase.id)).filter(
      (s) => s.id !== excludeSessionId,
    );
    const existingDays = new Set(existing.map((s) => istDate(s.startAt)));
    const clash = newDays.filter((d) => existingDays.has(d));
    if (clash.length) {
      throw conflict(
        "DAY_ALREADY_BOOKED",
        "You already have a session on that day",
        { dates: clash },
      );
    }

    // Sessions left.
    const left = ctx.purchase.totalSessions - existing.length;
    if (starts.length > left) {
      throw conflict(
        "NO_SESSIONS_LEFT",
        left > 0
          ? `You can book ${left} more session${left === 1 ? "" : "s"}`
          : "All sessions in this program are booked",
        { sessionsLeftToBook: Math.max(0, left) },
      );
    }

    // Weekly limit (Monday-start weeks, India time).
    const perWeek = new Map<string, number>();
    for (const day of [...existingDays, ...newDays]) {
      const week = weekStartOf(day);
      perWeek.set(week, (perWeek.get(week) ?? 0) + 1);
    }
    for (const [week, n] of perWeek) {
      if (n > ctx.perWeek) {
        throw conflict(
          "WEEKLY_LIMIT",
          `This program allows ${ctx.perWeek} session${ctx.perWeek === 1 ? "" : "s"} a week`,
          { weekStart: week, limit: ctx.perWeek },
        );
      }
    }

    // Everything within the program's weeks, counted from the first session.
    const allDays = [...existingDays, ...newDays].sort();
    const lastAllowed = addDays(allDays[0], ctx.purchase.totalWeeks * 7 - 1);
    const outside = newDays.filter((d) => d > lastAllowed);
    if (outside.length) {
      throw conflict(
        "OUTSIDE_PROGRAM_WINDOW",
        `All sessions must fall within ${ctx.purchase.totalWeeks} weeks of the first one (by ${lastAllowed})`,
        { until: lastAllowed, dates: outside },
      );
    }

    // Each time must be a real open slot with a free coach, athlete and court.
    const rangeStart = new Date(starts[0].getTime());
    const rangeEnd = new Date(starts[starts.length - 1].getTime() + slot);
    const evidence = await this.evidence(ctx, rangeStart, rangeEnd);
    evidence.busy = evidence.busy.filter((b) => b.id !== excludeSessionId);

    const picked: { start: Date; end: Date; facilityId: string }[] = [];
    const unavailable: { startAt: string; reason: string }[] = [];
    for (const start of starts) {
      const result = this.check(ctx, evidence, start, picked, now);
      if (result.ok) {
        picked.push({
          start,
          end: new Date(start.getTime() + slot),
          facilityId: result.facilityId,
        });
      } else {
        unavailable.push({
          startAt: start.toISOString(),
          reason: result.reason,
        });
      }
    }
    if (unavailable.length) {
      throw conflict(
        "SLOT_NOT_AVAILABLE",
        "Some of those times are no longer available",
        { slots: unavailable },
      );
    }
    return picked;
  }

  /** Is this start time a real, open slot — and which court would it use? */
  private check(
    ctx: BookingContext,
    evidence: Evidence,
    start: Date,
    picked: { start: Date; end: Date; facilityId: string }[],
    now: Date,
  ): SlotCheck {
    const end = new Date(start.getTime() + ctx.slotMs);
    if (start <= now) return { ok: false, reason: "in_the_past" };

    const window = evidence.windows.find(
      (w) =>
        w.startAt <= start &&
        end <= w.endAt &&
        (start.getTime() - w.startAt.getTime()) % ctx.slotMs === 0,
    );
    if (!window) return { ok: false, reason: "not_an_open_slot" };
    if (!evidence.publishedWeeks.has(weekStartOf(istDate(window.startAt)))) {
      return { ok: false, reason: "week_not_published" };
    }

    const interval = { start, end };
    const busy = [
      ...evidence.busy.map((b) => ({
        start: b.start,
        end: b.end,
        coachProfileId: b.coachProfileId,
        athleteProfileId: b.athleteProfileId,
        facilityId: b.facilityId,
      })),
      ...picked.map((p) => ({
        start: p.start,
        end: p.end,
        coachProfileId: ctx.purchase.coachProfileId,
        athleteProfileId: ctx.purchase.athleteProfileId,
        facilityId: p.facilityId,
      })),
    ];
    if (
      busy.some(
        (b) =>
          b.coachProfileId === ctx.purchase.coachProfileId &&
          overlaps(interval, b),
      )
    ) {
      return { ok: false, reason: "coach_busy" };
    }
    if (
      busy.some(
        (b) =>
          b.athleteProfileId === ctx.purchase.athleteProfileId &&
          overlaps(interval, b),
      )
    ) {
      return { ok: false, reason: "athlete_busy" };
    }

    const date = istDate(start);
    const weekday = weekdayOf(date);
    const startMin = minutesOf(istTime(start));
    const endMin = startMin + ctx.slotMs / 60_000;
    for (const facility of ctx.facilities) {
      const hours = facility.availability.find((a) => a.weekday === weekday);
      if (!hours || hours.isClosed || !hours.openTime || !hours.closeTime) {
        continue;
      }
      if (startMin < minutesOf(hours.openTime)) continue;
      if (endMin > minutesOf(hours.closeTime)) continue;
      if (
        busy.some((b) => b.facilityId === facility.id && overlaps(interval, b))
      ) {
        continue;
      }
      return { ok: true, facilityId: facility.id };
    }
    return { ok: false, reason: "no_court_free" };
  }

  // ======================================================================
  // Data
  // ======================================================================

  /** Loads and checks everything needed to book for one purchase. */
  private async context(
    user: UserWithProfiles,
    purchaseId: string,
  ): Promise<BookingContext> {
    const purchase = await this.prisma.programPurchase.findFirst({
      where: { id: purchaseId, purchasedByUserId: user.id },
      include: {
        enrollments: { orderBy: { position: "asc" }, take: 1 },
        program: { select: { sportId: true } },
        athleteProfile: { select: { communityId: true } },
      },
    });
    if (!purchase) throw new NotFoundException("Purchase not found");
    if (purchase.status !== "ACTIVE") {
      throw conflict(
        "PURCHASE_NOT_ACTIVE",
        purchase.status === "PENDING_PAYMENT"
          ? "Pay for the program before booking sessions"
          : "This program is no longer active",
        { status: purchase.status },
      );
    }
    const enrollment = purchase.enrollments[0];
    if (!enrollment) {
      throw conflict("NO_ENROLLMENT", "This program isn't ready for booking");
    }

    const communityId = purchase.athleteProfile.communityId;
    if (!communityId) {
      throw conflict(
        "ATHLETE_COMMUNITY_REQUIRED",
        "Choose the athlete's community (locality) before booking sessions",
      );
    }
    const venue = await this.prisma.venueProfile.findUnique({
      where: { communityId },
      include: {
        sportsSupported: {
          where: { sportId: purchase.program.sportId },
          include: {
            facilities: {
              include: { availability: true },
              orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
            },
          },
        },
      },
    });
    if (!venue) {
      throw conflict(
        "NO_VENUE_IN_COMMUNITY",
        "There is no venue in the athlete's community yet",
      );
    }
    const works = await this.prisma.coachVenue.findUnique({
      where: {
        coachProfileId_venueProfileId: {
          coachProfileId: purchase.coachProfileId,
          venueProfileId: venue.id,
        },
      },
      select: { id: true },
    });
    if (!works) {
      throw conflict(
        "COACH_NOT_AT_VENUE",
        "This coach doesn't train at the venue in the athlete's community",
      );
    }
    const facilities = venue.sportsSupported.flatMap((s) => s.facilities);
    if (facilities.length === 0) {
      throw conflict(
        "NO_FACILITY",
        "The venue has no court set up for this sport yet",
      );
    }

    return {
      purchase: {
        id: purchase.id,
        programId: purchase.programId,
        coachProfileId: purchase.coachProfileId,
        athleteProfileId: purchase.athleteProfileId,
        totalSessions: purchase.totalSessions,
        totalWeeks: purchase.totalWeeks,
      },
      enrollmentId: enrollment.id,
      perWeek: enrollment.sessionsPerWeek,
      slotMs: enrollment.sessionMinutes * 60_000,
      venueProfileId: venue.id,
      facilities,
    };
  }

  /** Open windows, published weeks and everyone's busy times in a range. */
  private async evidence(
    ctx: BookingContext,
    rangeStart: Date,
    rangeEnd: Date,
  ): Promise<Evidence> {
    const firstWeek = weekStartOf(istDate(rangeStart));
    const lastWeek = weekStartOf(istDate(new Date(rangeEnd.getTime() - 1)));
    const [windows, weeks, busy] = await Promise.all([
      this.prisma.coachAvailabilityWindow.findMany({
        where: {
          coachProfileId: ctx.purchase.coachProfileId,
          programId: ctx.purchase.programId,
          startAt: { lt: rangeEnd },
          endAt: { gt: rangeStart },
        },
        select: { startAt: true, endAt: true },
        orderBy: { startAt: "asc" },
      }),
      this.prisma.coachAvailabilityWeek.findMany({
        where: {
          coachProfileId: ctx.purchase.coachProfileId,
          programId: ctx.purchase.programId,
          weekStart: {
            gte: new Date(`${firstWeek}T00:00:00Z`),
            lte: new Date(`${lastWeek}T00:00:00Z`),
          },
        },
        select: { weekStart: true },
      }),
      this.prisma.trainingSession.findMany({
        where: {
          status: { in: [...LIVE_SESSION_STATUSES] },
          startAt: { lt: rangeEnd },
          endAt: { gt: rangeStart },
          OR: [
            { coachProfileId: ctx.purchase.coachProfileId },
            { athleteProfileId: ctx.purchase.athleteProfileId },
            { facilityId: { in: ctx.facilities.map((f) => f.id) } },
          ],
        },
        select: {
          id: true,
          startAt: true,
          endAt: true,
          coachProfileId: true,
          athleteProfileId: true,
          facilityId: true,
        },
      }),
    ]);
    return {
      windows,
      publishedWeeks: new Set(
        weeks.map((w) => w.weekStart.toISOString().slice(0, 10)),
      ),
      busy: busy.map((b) => ({
        id: b.id,
        start: b.startAt,
        end: b.endAt,
        coachProfileId: b.coachProfileId,
        athleteProfileId: b.athleteProfileId,
        facilityId: b.facilityId,
      })),
    };
  }

  private liveSessionsOf(purchaseId: string) {
    return this.prisma.trainingSession.findMany({
      where: { purchaseId, status: { in: [...LIVE_SESSION_STATUSES] } },
      select: { id: true, startAt: true },
      orderBy: { startAt: "asc" },
    });
  }

  private async leftToBook(purchaseId: string): Promise<number> {
    const purchase = await this.prisma.programPurchase.findUniqueOrThrow({
      where: { id: purchaseId },
      select: { totalSessions: true },
    });
    const booked = (await this.liveSessionsOf(purchaseId)).length;
    return Math.max(0, purchase.totalSessions - booked);
  }

  /**
   * Writes the sessions in one transaction. The database's no-overlap rules are
   * the last line of defence: if someone else took a time a moment ago, this
   * fails as a whole with SLOT_TAKEN and nothing is booked.
   */
  private async createSessions(
    ctx: BookingContext,
    plans: { start: Date; end: Date; facilityId: string }[],
    userId: string,
    replacingSessionId: string | undefined,
  ) {
    try {
      return await this.prisma.runInTransaction(async (tx) => {
        if (replacingSessionId) {
          await tx.trainingSession.update({
            where: { id: replacingSessionId },
            data: {
              status: "RESCHEDULED",
              cancelledAt: new Date(),
              cancelledByUserId: userId,
              cancelReason: "rescheduled",
            },
          });
        }
        const created: { id: string }[] = [];
        for (const plan of plans) {
          created.push(
            await tx.trainingSession.create({
              data: {
                kind: "PROGRAM_SESSION",
                purchaseId: ctx.purchase.id,
                curriculumEnrollmentId: ctx.enrollmentId,
                programId: ctx.purchase.programId,
                athleteProfileId: ctx.purchase.athleteProfileId,
                coachProfileId: ctx.purchase.coachProfileId,
                venueProfileId: ctx.venueProfileId,
                facilityId: plan.facilityId,
                startAt: plan.start,
                endAt: plan.end,
                rescheduledFromId: replacingSessionId ?? null,
              },
              select: { id: true },
            }),
          );
        }
        return created;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw conflict(
          "DAY_ALREADY_BOOKED",
          "You already have a session on that day",
        );
      }
      const text = error instanceof Error ? error.message : "";
      if (/23P01|exclusion constraint|no_overlap/i.test(text)) {
        throw conflict(
          "SLOT_TAKEN",
          "Someone just booked one of those times. Nothing was booked — please pick again.",
        );
      }
      throw error;
    }
  }

  private async requireOwnedBooked(user: UserWithProfiles, sessionId: string) {
    const session = await this.prisma.trainingSession.findFirst({
      where: { id: sessionId, athleteProfile: { userId: user.id } },
      select: { id: true, status: true, startAt: true, purchaseId: true },
    });
    if (!session) throw new NotFoundException("Session not found");
    if (session.status !== "BOOKED") {
      throw conflict(
        "SESSION_NOT_BOOKED",
        "Only an upcoming booked session can be changed",
        { status: session.status },
      );
    }
    return session;
  }

  private assertNotice(startAt: Date) {
    if (startAt.getTime() - Date.now() < this.cancelNoticeMs) {
      throw conflict(
        "TOO_LATE_TO_CHANGE",
        `Sessions can be changed up to ${Math.round(this.cancelNoticeMs / 3_600_000)} hours before they start`,
        { noticeHours: Math.round(this.cancelNoticeMs / 3_600_000) },
      );
    }
  }
}
