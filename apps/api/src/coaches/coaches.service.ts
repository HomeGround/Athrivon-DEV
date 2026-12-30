import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { ProgramsService } from "../programs/programs.service";
import { StorageService } from "../storage/storage.service";
import type { CoachSort, ListCoachesQueryDto } from "./dto/list-coaches.dto";

const coachListInclude = {
  user: { select: { fullName: true } },
  city: true,
  sports: {
    include: { sport: true },
    orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
  },
};

const coachDetailInclude = {
  ...coachListInclude,
  experiences: { orderBy: { sortOrder: "asc" as const } },
  certifications: { orderBy: { sortOrder: "asc" as const } },
  achievements: { orderBy: { sortOrder: "asc" as const } },
  mediaItems: { orderBy: { sortOrder: "asc" as const } },
  serviceableAreas: {
    include: { neighborhood: true },
    orderBy: { neighborhood: { sortOrder: "asc" as const } },
  },
  feedback: {
    include: { athleteProfile: { select: { fullName: true } } },
    orderBy: { createdAt: "desc" as const },
  },
};

@Injectable()
export class CoachesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly programs: ProgramsService,
  ) {}

  /** The sport a coach's card/profile should display price/experience for — the filtered sport when one's selected and the coach actually teaches it, else whichever sport is flagged primary, else the first by sortOrder. Callers only reach here once `sports.length > 0` is already guaranteed (see the `some: {}` filter in `list`/`detail`). */
  private pickDisplaySport<T extends { sportId: string; isPrimary: boolean }>(
    sports: T[],
    sportId?: string,
  ): T {
    const filtered = sportId && sports.find((s) => s.sportId === sportId);
    return filtered || sports.find((s) => s.isPrimary) || sports[0];
  }

  private sortCoaches<
    T extends {
      rating: number;
      experienceYears: number;
      pricePerSession: number;
    },
  >(coaches: T[], sort?: CoachSort): T[] {
    switch (sort) {
      case "rating":
        return [...coaches].sort((a, b) => b.rating - a.rating);
      case "experience":
        return [...coaches].sort(
          (a, b) => b.experienceYears - a.experienceYears,
        );
      case "price_low":
        return [...coaches].sort(
          (a, b) => a.pricePerSession - b.pricePerSession,
        );
      case "price_high":
        return [...coaches].sort(
          (a, b) => b.pricePerSession - a.pricePerSession,
        );
      default:
        return coaches;
    }
  }

  async list(query: ListCoachesQueryDto) {
    const { q, sportId, cityId, neighborhoodId, venueId, sort } = query;

    const coaches = await this.prisma.coachProfile.findMany({
      where: {
        // A coach with no sports configured yet isn't ready to be
        // publicly listed — the card/profile both need a display sport.
        sports: {
          some: sportId ? { sportId } : {},
        },
        ...(cityId && { cityId }),
        ...(neighborhoodId && {
          serviceableAreas: { some: { neighborhoodId } },
        }),
        // A coach trains at the venues in the neighborhoods they serve.
        ...(venueId && {
          AND: {
            serviceableAreas: {
              some: {
                neighborhood: {
                  communities: { some: { venue: { id: venueId } } },
                },
              },
            },
          },
        }),
        ...(q && {
          OR: [
            { user: { fullName: { contains: q, mode: "insensitive" } } },
            { city: { name: { contains: q, mode: "insensitive" } } },
            {
              sports: {
                some: { sport: { name: { contains: q, mode: "insensitive" } } },
              },
            },
          ],
        }),
      },
      include: coachListInclude,
    });

    const feedbackAgg = await this.prisma.coachFeedback.groupBy({
      by: ["coachProfileId"],
      where: { coachProfileId: { in: coaches.map((c) => c.id) } },
      _avg: { overallRating: true },
      _count: { _all: true },
    });
    const feedbackByCoach = new Map(
      feedbackAgg.map((row) => [row.coachProfileId, row]),
    );

    const shaped = coaches.map((coach) => {
      const displaySport = this.pickDisplaySport(coach.sports, sportId);
      const agg = feedbackByCoach.get(coach.id);
      const { avatarUrl, coverImageUrl } = this.storage.withProfileUrls(coach);

      return {
        id: coach.id,
        name: coach.user.fullName,
        sport: displaySport.sport.name,
        city: coach.city?.name ?? null,
        isVerified: coach.isVerified,
        avatarUrl,
        bannerUrl: coverImageUrl,
        experienceYears: displaySport.experienceYears,
        pricePerSession: displaySport.pricePerSession,
        rating: agg?._avg.overallRating ?? 0,
        reviewCount: agg?._count._all ?? 0,
      };
    });

    return this.sortCoaches(shaped, sort);
  }

  async detail(coachProfileId: string) {
    const coach = await this.prisma.coachProfile.findUnique({
      where: { id: coachProfileId },
      include: coachDetailInclude,
    });

    // Same "needs at least one sport to be public" rule as `list`, so a
    // not-yet-onboarded coach's profile 404s the same way an unknown id does.
    if (!coach || coach.sports.length === 0) {
      throw new NotFoundException("Coach not found");
    }

    const displaySport = this.pickDisplaySport(coach.sports);
    const { mediaItems, feedback, serviceableAreas, ...rest } = coach;
    const { avatarUrl, coverImageUrl } = this.storage.withProfileUrls(rest);

    const reviewCount = feedback.length;
    const rating =
      reviewCount === 0
        ? 0
        : feedback.reduce((sum, row) => sum + row.overallRating, 0) /
          reviewCount;

    // Programs athletes can buy from this coach, and how many athletes train with them.
    const [programCards, athletes, venues] = await Promise.all([
      this.programs.cardsForCoach(coach.id),
      this.prisma.programPurchase.findMany({
        where: {
          coachProfileId: coach.id,
          status: { in: ["ACTIVE", "COMPLETED"] },
        },
        distinct: ["athleteProfileId"],
        select: { athleteProfileId: true },
      }),
      this.prisma.venueProfile.findMany({
        where: {
          community: {
            neighborhoodId: {
              in: serviceableAreas.map((row) => row.neighborhoodId),
            },
          },
        },
        select: { user: { select: { fullName: true } } },
      }),
    ]);

    return {
      id: coach.id,
      name: coach.user.fullName,
      programs: programCards,
      programsCount: programCards.length,
      athletesCount: athletes.length,
      sport: displaySport.sport.name,
      city: coach.city?.name ?? null,
      neighborhoods: serviceableAreas.map((row) => row.neighborhood.name),
      isVerified: coach.isVerified,
      avatarUrl,
      bannerUrl: coverImageUrl,
      experienceYears: displaySport.experienceYears,
      pricePerSession: displaySport.pricePerSession,
      rating,
      reviewCount,
      bio: coach.bio,
      skills: coach.skills,
      sports: coach.sports.map(
        ({ sport, experienceYears, pricePerSession, isPrimary }) => ({
          sport: sport.name,
          experienceYears,
          pricePerSession,
          isPrimary,
        }),
      ),
      experiences: coach.experiences,
      certifications: coach.certifications,
      achievements: coach.achievements,
      mediaItems: mediaItems.map((item) => this.storage.withMediaItemUrl(item)),
      facilities: venues.map((venue) => venue.user.fullName),
      testimonials: feedback.map((row) => ({
        id: row.id,
        name: row.athleteProfile.fullName,
        rating: row.overallRating,
        comment: row.comment,
        createdAt: row.createdAt,
      })),
    };
  }
}
