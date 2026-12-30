import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { CatalogService } from "../catalog/catalog.service";
import { optionalString } from "../common/optional-string";
import { PrismaService } from "../prisma/prisma.service";
import {
  communityToReview,
  linkedCommunity,
} from "../venue-profile/venue-community";

/** Coach-only signup fields, captured in Supabase's user_metadata alongside full_name/mobile/role. */
interface CoachSignupMetadata {
  bio?: string;
  city?: string;
  primary_sport_id?: string;
  experience_years?: number;
  price_per_session?: number;
  certifications?: string[];
}

/** Venue-only signup fields, captured in Supabase's user_metadata alongside full_name/mobile/role. */
interface VenueSignupMetadata {
  address?: string;
  sports_supported?: string[];
  amenities?: string[];
  community_id?: string;
  community_name?: string;
}

const SELF_SERVICE_ROLES = [
  "ATHLETE",
  "COACH",
  "COACH_ASSISTANT",
  "VENUE",
] as const;

const userWithProfiles = Prisma.validator<Prisma.UserDefaultArgs>()({
  include: {
    athleteProfiles: {
      include: { city: true },
      orderBy: [{ isSelf: "desc" }, { createdAt: "asc" }],
    },
    coachProfile: {
      include: {
        city: true,
        sports: {
          include: { sport: true },
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        },
        experiences: { orderBy: { sortOrder: "asc" } },
        certifications: { orderBy: { sortOrder: "asc" } },
        achievements: { orderBy: { sortOrder: "asc" } },
        mediaItems: { orderBy: { sortOrder: "asc" } },
        serviceableAreas: {
          include: { neighborhood: true },
          orderBy: { neighborhood: { sortOrder: "asc" } },
        },
        programs: {
          include: {
            program: {
              include: {
                sport: true,
                schedule: { orderBy: { weekday: "asc" } },
              },
            },
          },
          orderBy: { sortOrder: "asc" },
        },
        feedback: {
          include: { athleteProfile: { select: { fullName: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    },
    venueProfile: {
      include: {
        city: true,
        sportsSupported: {
          include: {
            sport: true,
            facilities: {
              include: {
                availability: true,
                issues: { orderBy: { reportedAt: "desc" } },
              },
              orderBy: { sortOrder: "asc" },
            },
          },
          orderBy: { sortOrder: "asc" },
        },
        mediaItems: { orderBy: { sortOrder: "asc" } },
        feedback: { orderBy: { createdAt: "desc" } },
      },
    },
    coachAssistantProfile: {
      include: {
        assignments: { include: { coachProfile: true } },
      },
    },
  },
});

export type UserWithProfiles = Prisma.UserGetPayload<typeof userWithProfiles>;

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
  ) {}

  async updateMobile(
    user: UserWithProfiles,
    mobile: string | null | undefined,
  ): Promise<UserWithProfiles> {
    return this.prisma.user.update({
      where: { id: user.id },
      data: { mobile: optionalString(mobile) },
      ...userWithProfiles,
    });
  }

  findBySupabaseId(supabaseId: string): Promise<UserWithProfiles | null> {
    return this.prisma.user.findUnique({
      where: { supabaseId },
      ...userWithProfiles,
    });
  }

  /**
   * Looks up the app-level User row for a Supabase identity, creating it on
   * first sight (just-in-time provisioning) from the metadata captured at
   * signup — `full_name` / `mobile` / `role` are set via `supabase.auth.signUp`'s
   * `options.data`. Coach Assistants don't self-signup (there's no
   * COACH_ASSISTANT option on the public signup form — an admin grants the
   * role later), so there's no signup metadata to seed; the profile row is
   * still created empty here for consistency, the same way every other
   * role always has one.
   */
  async getOrCreateUser(supabaseUser: SupabaseUser): Promise<UserWithProfiles> {
    const existing = await this.findBySupabaseId(supabaseUser.id);
    const user = existing ?? (await this.createUser(supabaseUser));

    if (
      user.role === "ATHLETE" &&
      !user.athleteProfiles.some((profile) => profile.isSelf)
    ) {
      return this.createSelfAthleteProfile(user.id, user.fullName);
    }

    if (user.role === "COACH" && !user.coachProfile) {
      return this.createCoachProfile(
        user.id,
        supabaseUser.user_metadata as CoachSignupMetadata,
      );
    }

    if (user.role === "VENUE" && !user.venueProfile) {
      return this.createVenueProfile(
        user.id,
        supabaseUser.user_metadata as VenueSignupMetadata,
      );
    }

    if (user.role === "COACH_ASSISTANT" && !user.coachAssistantProfile) {
      return this.createCoachAssistantProfile(user.id);
    }

    return user;
  }

  private async createUser(
    supabaseUser: SupabaseUser,
  ): Promise<UserWithProfiles> {
    const metadata = supabaseUser.user_metadata as {
      full_name?: string;
      mobile?: string;
      role?: string;
      // ATHLETE-only signup checkbox — see the note on User.isParent.
      is_parent?: boolean;
    };

    return this.prisma.user.create({
      data: {
        supabaseId: supabaseUser.id,
        email: supabaseUser.email!,
        fullName: metadata.full_name || supabaseUser.email!.split("@")[0],
        mobile: metadata.mobile || null,
        // Signup metadata is client-controlled, so only the roles a person may
        // pick for themselves are honored. ADMIN is deliberately absent: admins
        // are created from the terminal or by invite (see AdminModule), never here.
        role:
          SELF_SERVICE_ROLES.find((role) => role === metadata.role) ??
          "ATHLETE",
        isParent: metadata.is_parent === true,
      },
      ...userWithProfiles,
    });
  }

  /**
   * Athletes always have exactly one isSelf AthleteProfile, even a
   * completely empty one — same reasoning as createCoachProfile. Created
   * for every athlete regardless of User.isParent: a parent's own athlete
   * identity is still a real profile (e.g. they may also book sessions for
   * themselves), it's only the ability to add *additional* (child) profiles
   * that isParent gates — enforced in AthleteProfileService, not here.
   */
  private async createSelfAthleteProfile(
    userId: string,
    fullName: string,
  ): Promise<UserWithProfiles> {
    await this.prisma.athleteProfile.create({
      data: { userId, isSelf: true, fullName },
    });

    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      ...userWithProfiles,
    });
  }

  /**
   * Coaches always have a CoachProfile row, even a completely empty one —
   * the portfolio page edits it in place from the first visit, so there's
   * no separate "create your profile" step that could leave it missing.
   * When the coach signup form captured sport/experience/price/certifications
   * (in `user_metadata`, since this may run long after the signup request
   * itself — see the email-confirmation note on `getOrCreateUser`), those
   * seed the profile here; each piece is independently best-effort so a
   * missing or invalid field never blocks the profile row from being
   * created at all — it just leaves that piece for the coach to fill in
   * later via the portfolio page, same as before this existed.
   */
  private async createCoachProfile(
    userId: string,
    metadata: CoachSignupMetadata,
  ): Promise<UserWithProfiles> {
    const profile = await this.prisma.coachProfile.create({
      data: {
        userId,
        bio: optionalString(metadata.bio),
        addressCity: optionalString(metadata.city),
      },
    });

    const experienceYears = Number(metadata.experience_years);
    const pricePerSession = Number(metadata.price_per_session);
    if (
      metadata.primary_sport_id &&
      Number.isInteger(experienceYears) &&
      Number.isInteger(pricePerSession)
    ) {
      const sport = await this.catalog
        .requireActiveSport(metadata.primary_sport_id)
        .catch(() => null);

      if (sport) {
        await this.prisma.coachSport.create({
          data: {
            coachProfileId: profile.id,
            sportId: sport.id,
            experienceYears,
            pricePerSession,
            isPrimary: true,
          },
        });
      }
    }

    const certifications = (metadata.certifications ?? [])
      .filter(
        (title): title is string =>
          typeof title === "string" && title.trim().length > 0,
      )
      .map((title) => title.trim());
    if (certifications.length > 0) {
      await this.prisma.coachCertification.createMany({
        data: certifications.map((title, index) => ({
          coachProfileId: profile.id,
          title,
          sortOrder: index,
        })),
      });
    }

    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      ...userWithProfiles,
    });
  }

  /**
   * Venues always have a VenueProfile row, even a completely empty one —
   * same reasoning as createCoachProfile. The signup form's address is a
   * single free-text field, so it seeds addressStreet only; the
   * catalog-linked cityId (for structured search) and the rest of the
   * structured address are left for a future profile-editing page, exactly
   * like CoachProfile.addressCity vs. cityId today. sportsSupported
   * is matched best-effort by name against the active Sport catalog — a
   * typo or unrecognized sport just doesn't get linked, same
   * fail-soft philosophy as createCoachProfile's certifications.
   */
  private async createVenueProfile(
    userId: string,
    metadata: VenueSignupMetadata,
  ): Promise<UserWithProfiles> {
    const profile = await this.prisma.venueProfile.create({
      data: {
        userId,
        addressStreet: optionalString(metadata.address),
        amenities: (metadata.amenities ?? [])
          .filter(
            (item): item is string =>
              typeof item === "string" && item.trim().length > 0,
          )
          .map((item) => item.trim()),
      },
    });

    await this.seedVenueCommunity(profile.id, metadata);

    const requestedSports = (metadata.sports_supported ?? [])
      .filter(
        (name): name is string =>
          typeof name === "string" && name.trim().length > 0,
      )
      .map((name) => name.trim().toLowerCase());

    if (requestedSports.length > 0) {
      const activeSports = await this.catalog.listSports();
      const matchedSports = activeSports.filter((sport) =>
        requestedSports.includes(sport.name.toLowerCase()),
      );

      if (matchedSports.length > 0) {
        await this.prisma.venueSport.createMany({
          data: matchedSports.map((sport) => ({
            venueProfileId: profile.id,
            sportId: sport.id,
          })),
        });
      }
    }

    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      ...userWithProfiles,
    });
  }

  /**
   * Best-effort like the rest of the signup seeding: a community that is gone
   * or already has a venue is left empty, to be picked on the profile page.
   */
  private async seedVenueCommunity(
    venueProfileId: string,
    metadata: VenueSignupMetadata,
  ) {
    const name = optionalString(metadata.community_name);
    try {
      if (metadata.community_id) {
        const community = await this.catalog.requireActiveCommunity(
          metadata.community_id,
        );
        await this.prisma.venueProfile.update({
          where: { id: venueProfileId },
          data: linkedCommunity(community),
        });
      } else if (name) {
        await this.prisma.venueProfile.update({
          where: { id: venueProfileId },
          data: communityToReview(name),
        });
      }
    } catch (error) {
      this.logger.warn(
        `Community not set for venue ${venueProfileId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /** No signup metadata to seed — see the note on getOrCreateUser. Which coach(es) this assistant works under is set later via CoachAssistantAssignment, through the admin page. */
  private async createCoachAssistantProfile(
    userId: string,
  ): Promise<UserWithProfiles> {
    await this.prisma.coachAssistantProfile.create({ data: { userId } });

    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      ...userWithProfiles,
    });
  }
}
