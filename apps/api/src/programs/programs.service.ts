import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import type { UserWithProfiles } from "../users/users.service";
import type { HomeQueryDto, ListProgramsQueryDto } from "./dto/programs.dto";
import {
  backingStageId,
  liveInclude,
  liveWhere,
  requireLive,
  sellableValues,
  type LiveCoachProgram,
} from "./live-program";

const TIER_LABEL: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  TOURNAMENT: "Tournament",
};

/** What athletes browse: coaches' published levels, with the coach's own price. */
@Injectable()
export class ProgramsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  // ----------------------------------------------------------------------
  // Cards
  // ----------------------------------------------------------------------

  /** The listing card. Null when the program can't be sold yet. */
  card(live: LiveCoachProgram) {
    const values = sellableValues(live);
    if (!values) return null;
    const { program, coachProfile } = live;
    return {
      id: live.id,
      programId: program.id,
      name: program.name,
      description: program.description,
      sport: program.sport,
      tier: program.tier,
      level: program.tier ? TIER_LABEL[program.tier] : null,
      durationWeeks: values.durationWeeks,
      sessionsPerWeek: values.sessionsPerWeek,
      totalSessions: values.totalSessions,
      sessionMinutes: values.sessionMinutesText,
      priceMinor: values.priceMinor,
      currency: values.currency,
      // The app shows its own sport artwork until programs get pictures.
      imageUrl: null,
      coach: {
        id: coachProfile.id,
        name: coachProfile.user.fullName,
        avatarUrl: this.storage.buildPublicUrl(coachProfile.avatarPath),
        city: coachProfile.city?.name ?? null,
      },
    };
  }

  /** Cards for one coach (used on the coach profile). */
  async cardsForCoach(coachProfileId: string) {
    const rows = await this.prisma.coachProgram.findMany({
      where: { ...liveWhere, coachProfileId },
      include: liveInclude,
      orderBy: { program: { levelNumber: "asc" } },
    });
    return rows.flatMap((row) => this.card(row) ?? []);
  }

  // ----------------------------------------------------------------------
  // Browse
  // ----------------------------------------------------------------------

  /** Published levels; for an athlete, only coaches serving their neighborhood. */
  async list(query: ListProgramsQueryDto, user?: UserWithProfiles) {
    const area = await this.areaOf(user, query.athleteProfileId);
    return this.search(query, area.neighborhoodId);
  }

  private async search(query: ListProgramsQueryDto, neighborhoodId?: string) {
    const rows = await this.prisma.coachProgram.findMany({
      where: {
        ...liveWhere,
        program: {
          ...(liveWhere.program as object),
          ...(query.sportId && { sportId: query.sportId }),
          ...(query.tier && { tier: query.tier }),
        },
        coachProfile: {
          user: { deactivatedAt: null },
          ...(query.cityId && { cityId: query.cityId }),
          ...(neighborhoodId && {
            serviceableAreas: { some: { neighborhoodId } },
          }),
        },
        ...(query.q && {
          OR: [
            { program: { name: { contains: query.q, mode: "insensitive" } } },
            {
              program: {
                sport: { name: { contains: query.q, mode: "insensitive" } },
              },
            },
            {
              coachProfile: {
                user: {
                  fullName: { contains: query.q, mode: "insensitive" },
                },
              },
            },
          ],
        }),
      },
      include: liveInclude,
    });

    let cards = rows.flatMap((row) => {
      const card = this.card(row);
      return card ? [{ card, publishedAt: row.publishedAt as Date }] : [];
    });

    const sort = query.sort ?? "newest";
    if (sort === "price_low") {
      cards.sort((a, b) => a.card.priceMinor - b.card.priceMinor);
    } else if (sort === "price_high") {
      cards.sort((a, b) => b.card.priceMinor - a.card.priceMinor);
    } else if (sort === "popular") {
      const counts = await this.purchaseCounts();
      cards.sort(
        (a, b) =>
          (counts.get(key(b.card)) ?? 0) - (counts.get(key(a.card)) ?? 0) ||
          b.publishedAt.getTime() - a.publishedAt.getTime(),
      );
    } else {
      cards.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const total = cards.length;
    cards = cards.slice((page - 1) * limit, page * limit);
    return { total, page, limit, items: cards.map((c) => c.card) };
  }

  /** "Picked for you" and "Popular in <city>". */
  async home(query: HomeQueryDto, user?: UserWithProfiles) {
    const sportIds = (query.sportIds ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);
    const { profile, neighborhoodId } = await this.areaOf(
      user,
      query.athleteProfileId,
    );
    // A neighborhood is already narrower than a city.
    const cityId =
      query.cityId ??
      (neighborhoodId ? undefined : (profile?.cityId ?? undefined));

    const all = await this.search(
      { cityId, sort: "popular", limit: 50 },
      neighborhoodId,
    );
    const picked =
      (sportIds.length > 0
        ? all.items.find((item) => sportIds.includes(item.sport.id))
        : undefined) ??
      all.items[0] ??
      null;
    return {
      cityId: cityId ?? null,
      pickedForYou: picked,
      popular: all.items.filter((item) => item.id !== picked?.id).slice(0, 10),
    };
  }

  // ----------------------------------------------------------------------
  // Detail
  // ----------------------------------------------------------------------

  async detail(
    coachProgramId: string,
    user?: UserWithProfiles,
    athleteProfileId?: string,
  ) {
    const live = await requireLive(this.prisma, coachProgramId);
    const card = this.card(live);
    if (!card) throw new NotFoundException("Program not found");

    const stageId = await backingStageId(this.prisma, live.programId);
    const [skills, programsCount, athletesCount, saved, venue] =
      await Promise.all([
        stageId
          ? this.prisma.skill.findMany({
              where: { curriculumId: stageId, isActive: true },
              orderBy: { sortOrder: "asc" },
              select: { id: true, name: true },
            })
          : [],
        this.prisma.coachProgram.count({
          where: { ...liveWhere, coachProfileId: live.coachProfileId },
        }),
        this.athletesCount(live.coachProfileId),
        user
          ? this.prisma.savedProgram.findUnique({
              where: {
                userId_coachProgramId: { userId: user.id, coachProgramId },
              },
              select: { id: true },
            })
          : null,
        this.venueFor(live.coachProfileId, user, athleteProfileId),
      ]);

    const coach = live.coachProfile;
    const experience = coach.sports.find(
      (sport) => sport.sportId === live.program.sportId,
    );
    const [full] = await Promise.all([
      this.prisma.coachProfile.findUnique({
        where: { id: coach.id },
        select: {
          headline: true,
          bio: true,
          certifications: {
            orderBy: { sortOrder: "asc" },
            select: { title: true, issuer: true, issueYear: true },
          },
        },
      }),
    ]);

    return {
      ...card,
      version: sellableValues(live)?.version ?? null,
      isSaved: Boolean(saved),
      whatYoullBuild: {
        total: skills.length,
        skills: skills.slice(0, 12).map((skill) => skill.name),
      },
      coach: {
        ...card.coach,
        headline: full?.headline ?? null,
        bio: full?.bio ?? null,
        sportName: live.program.sport.name,
        yearsCoaching: experience?.experienceYears ?? null,
        programsCount,
        athletesCount,
        certifications: full?.certifications ?? [],
      },
      venue,
    };
  }

  // ----------------------------------------------------------------------
  // Saved
  // ----------------------------------------------------------------------

  async save(user: UserWithProfiles, coachProgramId: string) {
    await requireLive(this.prisma, coachProgramId);
    await this.prisma.savedProgram.upsert({
      where: { userId_coachProgramId: { userId: user.id, coachProgramId } },
      create: { userId: user.id, coachProgramId },
      update: {},
    });
    return { id: coachProgramId, isSaved: true };
  }

  async unsave(user: UserWithProfiles, coachProgramId: string) {
    await this.prisma.savedProgram.deleteMany({
      where: { userId: user.id, coachProgramId },
    });
    return { id: coachProgramId, isSaved: false };
  }

  async listSaved(user: UserWithProfiles) {
    const rows = await this.prisma.savedProgram.findMany({
      where: { userId: user.id, coachProgram: liveWhere },
      orderBy: { createdAt: "desc" },
      include: { coachProgram: { include: liveInclude } },
    });
    return rows.flatMap((row) => this.card(row.coachProgram) ?? []);
  }

  // ----------------------------------------------------------------------
  // Helpers
  // ----------------------------------------------------------------------

  private async purchaseCounts(): Promise<Map<string, number>> {
    const grouped = await this.prisma.programPurchase.groupBy({
      by: ["programId", "coachProfileId"],
      where: { status: { in: ["ACTIVE", "COMPLETED"] } },
      _count: { _all: true },
    });
    return new Map(
      grouped.map((g) => [`${g.programId}:${g.coachProfileId}`, g._count._all]),
    );
  }

  private async athletesCount(coachProfileId: string): Promise<number> {
    const rows = await this.prisma.programPurchase.findMany({
      where: { coachProfileId, status: { in: ["ACTIVE", "COMPLETED"] } },
      distinct: ["athleteProfileId"],
      select: { athleteProfileId: true },
    });
    return rows.length;
  }

  /** The athlete a browse request is for, and their community's neighborhood. */
  private async areaOf(user?: UserWithProfiles, athleteProfileId?: string) {
    const profile = user?.athleteProfiles.find((p) =>
      athleteProfileId ? p.id === athleteProfileId : p.isSelf,
    );
    if (athleteProfileId && !profile) {
      throw new NotFoundException("Athlete not found");
    }
    const community = profile?.communityId
      ? await this.prisma.community.findUnique({
          where: { id: profile.communityId },
          select: { id: true, neighborhoodId: true },
        })
      : null;
    return {
      profile,
      communityId: community?.id,
      neighborhoodId: community?.neighborhoodId,
    };
  }

  /**
   * "Where you'll train": the venue of the athlete's community, when this coach
   * serves its neighborhood.
   */
  private async venueFor(
    coachProfileId: string,
    user?: UserWithProfiles,
    athleteProfileId?: string,
  ) {
    const { communityId } = await this.areaOf(user, athleteProfileId);
    if (!communityId) return null;
    const venue = await this.prisma.venueProfile.findFirst({
      where: {
        communityId,
        community: {
          neighborhood: {
            coachServiceableAreas: { some: { coachProfileId } },
          },
        },
      },
      include: {
        user: { select: { fullName: true } },
        city: { select: { name: true } },
        community: { select: { name: true, neighborhood: true } },
      },
    });
    if (!venue) return null;
    return {
      id: venue.id,
      name: venue.user.fullName,
      area: venue.community?.neighborhood.name ?? null,
      community: venue.community?.name ?? null,
      city: venue.city?.name ?? null,
    };
  }
}

function key(card: { programId: string; coach: { id: string } }) {
  return `${card.programId}:${card.coach.id}`;
}
