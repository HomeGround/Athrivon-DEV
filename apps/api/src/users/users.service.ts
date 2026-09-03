import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { CatalogService } from "../catalog/catalog.service";
import { optionalString } from "../common/optional-string";
import { PrismaService } from "../prisma/prisma.service";

/** Coach-only signup fields, captured in Supabase's user_metadata alongside full_name/mobile/role. */
interface CoachSignupMetadata {
  bio?: string;
  city?: string;
  primary_sport_id?: string;
  experience_years?: number;
  price_per_session?: number;
  certifications?: string[];
}

const userWithCoachProfile = Prisma.validator<Prisma.UserDefaultArgs>()({
  include: {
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
      },
    },
  },
});

export type UserWithCoachProfile = Prisma.UserGetPayload<
  typeof userWithCoachProfile
>;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
  ) {}

  async updateMobile(
    user: UserWithCoachProfile,
    mobile: string | null | undefined,
  ): Promise<UserWithCoachProfile> {
    return this.prisma.user.update({
      where: { id: user.id },
      data: { mobile: optionalString(mobile) },
      ...userWithCoachProfile,
    });
  }

  findBySupabaseId(supabaseId: string): Promise<UserWithCoachProfile | null> {
    return this.prisma.user.findUnique({
      where: { supabaseId },
      ...userWithCoachProfile,
    });
  }

  /**
   * Looks up the app-level User row for a Supabase identity, creating it on
   * first sight (just-in-time provisioning) from the metadata captured at
   * signup — `full_name` / `mobile` / `role` are set via `supabase.auth.signUp`'s
   * `options.data`.
   */
  async getOrCreateUser(
    supabaseUser: SupabaseUser,
  ): Promise<UserWithCoachProfile> {
    const existing = await this.findBySupabaseId(supabaseUser.id);
    const user = existing ?? (await this.createUser(supabaseUser));

    if (user.role === "COACH" && !user.coachProfile) {
      return this.createCoachProfile(
        user.id,
        supabaseUser.user_metadata as CoachSignupMetadata,
      );
    }

    return user;
  }

  private async createUser(
    supabaseUser: SupabaseUser,
  ): Promise<UserWithCoachProfile> {
    const metadata = supabaseUser.user_metadata as {
      full_name?: string;
      mobile?: string;
      role?: "ATHLETE" | "COACH" | "COACH_ASSISTANT" | "VENUE";
    };

    return this.prisma.user.create({
      data: {
        supabaseId: supabaseUser.id,
        email: supabaseUser.email!,
        fullName: metadata.full_name || supabaseUser.email!.split("@")[0],
        mobile: metadata.mobile || null,
        role: metadata.role ?? "ATHLETE",
      },
      ...userWithCoachProfile,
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
  ): Promise<UserWithCoachProfile> {
    const profile = await this.prisma.coachProfile.create({
      data: {
        userId,
        bio: optionalString(metadata.bio),
        primaryAddressCity: optionalString(metadata.city),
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
      .filter((title): title is string => typeof title === "string" && title.trim().length > 0)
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
      ...userWithCoachProfile,
    });
  }
}
