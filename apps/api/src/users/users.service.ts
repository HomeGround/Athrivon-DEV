import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { optionalString } from "../common/optional-string";
import { PrismaService } from "../prisma/prisma.service";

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
  constructor(private readonly prisma: PrismaService) {}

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
      return this.createEmptyCoachProfile(user.id);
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
   */
  private async createEmptyCoachProfile(
    userId: string,
  ): Promise<UserWithCoachProfile> {
    await this.prisma.coachProfile.create({ data: { userId } });
    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      ...userWithCoachProfile,
    });
  }
}
