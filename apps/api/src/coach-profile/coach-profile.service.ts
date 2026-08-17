import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { optionalString } from "../common/optional-string";
import { PrismaService } from "../prisma/prisma.service";
import type { UserWithCoachProfile } from "../users/users.service";
import type {
  AchievementDto,
  CertificationDto,
  CoachSportDto,
  ExperienceDto,
  MediaItemDto,
  ProfileHeaderDto,
  UpdateAddressesDto,
} from "./dto/coach-profile.dto";

@Injectable()
export class CoachProfileService {
  constructor(private readonly prisma: PrismaService) {}

  private assertCoach(user: UserWithCoachProfile) {
    if (user.role !== "COACH")
      throw new ForbiddenException("Coach account required");
  }

  private requireCoachProfileId(user: UserWithCoachProfile): string {
    this.assertCoach(user);
    if (!user.coachProfile)
      throw new NotFoundException("Profile not created yet");
    return user.coachProfile.id;
  }

  // ---------------------------------------------------------------------
  // Header
  // ---------------------------------------------------------------------

  // Only fields present in the request are written — callers (header edit
  // dialog, contact edit dialog) each own a subset of these fields and must
  // not clobber the ones they don't show.
  async updateHeader(user: UserWithCoachProfile, input: ProfileHeaderDto) {
    const profileId = this.requireCoachProfileId(user);

    return this.prisma.coachProfile.update({
      where: { id: profileId },
      data: {
        ...(input.location !== undefined && {
          location: optionalString(input.location),
        }),
        ...(input.headline !== undefined && {
          headline: optionalString(input.headline),
        }),
        ...(input.avatarUrl !== undefined && {
          avatarUrl: optionalString(input.avatarUrl),
        }),
        ...(input.coverImageUrl !== undefined && {
          coverImageUrl: optionalString(input.coverImageUrl),
        }),
      },
    });
  }

  // ---------------------------------------------------------------------
  // Sports — a coach can teach several; exactly one is primary whenever
  // they have at least one. That invariant is enforced here, not in the
  // DB: adding a coach's first sport always makes it primary; making any
  // other sport primary demotes the rest in the same transaction; you
  // can't un-primary a sport except by making a different one primary;
  // deleting the primary promotes the next one (by sortOrder) if any remain.
  // ---------------------------------------------------------------------

  async addSport(user: UserWithCoachProfile, input: CoachSportDto) {
    const profileId = this.requireCoachProfileId(user);
    const existingCount = await this.prisma.coachSport.count({
      where: { coachProfileId: profileId },
    });
    const makePrimary = Boolean(input.isPrimary) || existingCount === 0;

    return this.prisma.$transaction(async (tx) => {
      if (makePrimary) {
        await tx.coachSport.updateMany({
          where: { coachProfileId: profileId },
          data: { isPrimary: false },
        });
      }

      return tx.coachSport.create({
        data: {
          coachProfileId: profileId,
          sport: input.sport,
          experienceYears: input.experienceYears,
          pricePerSession: input.pricePerSession,
          isPrimary: makePrimary,
          sortOrder: existingCount,
        },
      });
    });
  }

  async updateSport(
    user: UserWithCoachProfile,
    id: string,
    input: CoachSportDto,
  ) {
    const profileId = this.requireCoachProfileId(user);
    const existing = await this.prisma.coachSport.findFirst({
      where: { id, coachProfileId: profileId },
    });
    if (!existing) throw new NotFoundException("Sport not found");

    const makePrimary = Boolean(input.isPrimary) && !existing.isPrimary;

    return this.prisma.$transaction(async (tx) => {
      if (makePrimary) {
        await tx.coachSport.updateMany({
          where: { coachProfileId: profileId, id: { not: id } },
          data: { isPrimary: false },
        });
      }

      return tx.coachSport.update({
        where: { id },
        data: {
          sport: input.sport,
          experienceYears: input.experienceYears,
          pricePerSession: input.pricePerSession,
          ...(makePrimary ? { isPrimary: true } : {}),
        },
      });
    });
  }

  async deleteSport(user: UserWithCoachProfile, id: string) {
    const profileId = this.requireCoachProfileId(user);
    const existing = await this.prisma.coachSport.findFirst({
      where: { id, coachProfileId: profileId },
    });
    if (!existing) return;

    await this.prisma.$transaction(async (tx) => {
      await tx.coachSport.delete({ where: { id } });

      if (existing.isPrimary) {
        const next = await tx.coachSport.findFirst({
          where: { coachProfileId: profileId },
          orderBy: { sortOrder: "asc" },
        });
        if (next) {
          await tx.coachSport.update({
            where: { id: next.id },
            data: { isPrimary: true },
          });
        }
      }
    });
  }

  async updateBio(user: UserWithCoachProfile, bio: string) {
    const profileId = this.requireCoachProfileId(user);

    return this.prisma.coachProfile.update({
      where: { id: profileId },
      data: { bio: optionalString(bio) },
    });
  }

  async updateAddresses(user: UserWithCoachProfile, input: UpdateAddressesDto) {
    const profileId = this.requireCoachProfileId(user);

    return this.prisma.coachProfile.update({
      where: { id: profileId },
      data: {
        primaryAddressStreet: optionalString(input.primaryAddressStreet),
        primaryAddressLocality: optionalString(input.primaryAddressLocality),
        primaryAddressCity: optionalString(input.primaryAddressCity),
        primaryAddressState: optionalString(input.primaryAddressState),
        primaryAddressCountry: optionalString(input.primaryAddressCountry),
        primaryAddressZipcode: optionalString(input.primaryAddressZipcode),
        temporaryAddressStreet: optionalString(input.temporaryAddressStreet),
        temporaryAddressLocality: optionalString(
          input.temporaryAddressLocality,
        ),
        temporaryAddressCity: optionalString(input.temporaryAddressCity),
        temporaryAddressState: optionalString(input.temporaryAddressState),
        temporaryAddressCountry: optionalString(input.temporaryAddressCountry),
        temporaryAddressZipcode: optionalString(input.temporaryAddressZipcode),
      },
    });
  }

  async updateSkills(user: UserWithCoachProfile, skills: string[]) {
    const profileId = this.requireCoachProfileId(user);

    const cleaned = Array.from(
      new Set(skills.map((skill) => skill.trim()).filter(Boolean)),
    ).slice(0, 30);

    return this.prisma.coachProfile.update({
      where: { id: profileId },
      data: { skills: cleaned },
    });
  }

  // ---------------------------------------------------------------------
  // Experience
  // ---------------------------------------------------------------------

  async addExperience(user: UserWithCoachProfile, input: ExperienceDto) {
    const profileId = this.requireCoachProfileId(user);
    const sortOrder = await this.prisma.coachExperience.count({
      where: { coachProfileId: profileId },
    });

    return this.prisma.coachExperience.create({
      data: {
        coachProfileId: profileId,
        title: input.title,
        organization: input.organization,
        location: optionalString(input.location),
        startDate: new Date(input.startDate),
        endDate: input.endDate ? new Date(input.endDate) : null,
        description: optionalString(input.description),
        sortOrder,
      },
    });
  }

  async updateExperience(
    user: UserWithCoachProfile,
    id: string,
    input: ExperienceDto,
  ) {
    const profileId = this.requireCoachProfileId(user);
    const existing = await this.prisma.coachExperience.findFirst({
      where: { id, coachProfileId: profileId },
    });
    if (!existing) throw new NotFoundException("Experience entry not found");

    return this.prisma.coachExperience.update({
      where: { id },
      data: {
        title: input.title,
        organization: input.organization,
        location: optionalString(input.location),
        startDate: new Date(input.startDate),
        endDate: input.endDate ? new Date(input.endDate) : null,
        description: optionalString(input.description),
      },
    });
  }

  async deleteExperience(user: UserWithCoachProfile, id: string) {
    const profileId = this.requireCoachProfileId(user);
    await this.prisma.coachExperience.deleteMany({
      where: { id, coachProfileId: profileId },
    });
  }

  // ---------------------------------------------------------------------
  // Certifications
  // ---------------------------------------------------------------------

  async addCertification(user: UserWithCoachProfile, input: CertificationDto) {
    const profileId = this.requireCoachProfileId(user);
    const sortOrder = await this.prisma.coachCertification.count({
      where: { coachProfileId: profileId },
    });

    return this.prisma.coachCertification.create({
      data: {
        coachProfileId: profileId,
        title: input.title,
        issuer: input.issuer,
        issueYear: input.issueYear ?? null,
        credentialUrl: optionalString(input.credentialUrl),
        sortOrder,
      },
    });
  }

  async updateCertification(
    user: UserWithCoachProfile,
    id: string,
    input: CertificationDto,
  ) {
    const profileId = this.requireCoachProfileId(user);
    const existing = await this.prisma.coachCertification.findFirst({
      where: { id, coachProfileId: profileId },
    });
    if (!existing) throw new NotFoundException("Certification not found");

    return this.prisma.coachCertification.update({
      where: { id },
      data: {
        title: input.title,
        issuer: input.issuer,
        issueYear: input.issueYear ?? null,
        credentialUrl: optionalString(input.credentialUrl),
      },
    });
  }

  async deleteCertification(user: UserWithCoachProfile, id: string) {
    const profileId = this.requireCoachProfileId(user);
    await this.prisma.coachCertification.deleteMany({
      where: { id, coachProfileId: profileId },
    });
  }

  // ---------------------------------------------------------------------
  // Achievements
  // ---------------------------------------------------------------------

  async addAchievement(user: UserWithCoachProfile, input: AchievementDto) {
    const profileId = this.requireCoachProfileId(user);
    const sortOrder = await this.prisma.coachAchievement.count({
      where: { coachProfileId: profileId },
    });

    return this.prisma.coachAchievement.create({
      data: {
        coachProfileId: profileId,
        title: input.title,
        year: input.year ?? null,
        description: optionalString(input.description),
        sortOrder,
      },
    });
  }

  async updateAchievement(
    user: UserWithCoachProfile,
    id: string,
    input: AchievementDto,
  ) {
    const profileId = this.requireCoachProfileId(user);
    const existing = await this.prisma.coachAchievement.findFirst({
      where: { id, coachProfileId: profileId },
    });
    if (!existing) throw new NotFoundException("Achievement not found");

    return this.prisma.coachAchievement.update({
      where: { id },
      data: {
        title: input.title,
        year: input.year ?? null,
        description: optionalString(input.description),
      },
    });
  }

  async deleteAchievement(user: UserWithCoachProfile, id: string) {
    const profileId = this.requireCoachProfileId(user);
    await this.prisma.coachAchievement.deleteMany({
      where: { id, coachProfileId: profileId },
    });
  }

  // ---------------------------------------------------------------------
  // Media gallery
  // ---------------------------------------------------------------------

  async addMediaItem(user: UserWithCoachProfile, input: MediaItemDto) {
    const profileId = this.requireCoachProfileId(user);
    const sortOrder = await this.prisma.coachMediaItem.count({
      where: { coachProfileId: profileId },
    });

    return this.prisma.coachMediaItem.create({
      data: {
        coachProfileId: profileId,
        url: input.url,
        type: input.type,
        caption: optionalString(input.caption),
        sortOrder,
      },
    });
  }

  async deleteMediaItem(user: UserWithCoachProfile, id: string) {
    const profileId = this.requireCoachProfileId(user);
    await this.prisma.coachMediaItem.deleteMany({
      where: { id, coachProfileId: profileId },
    });
  }
}
