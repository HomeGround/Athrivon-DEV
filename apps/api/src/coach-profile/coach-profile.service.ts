import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { CatalogService } from "../catalog/catalog.service";
import { optionalString } from "../common/optional-string";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import type { UserWithProfiles } from "../users/users.service";
import type {
  AchievementDto,
  CertificationDto,
  CoachSportDto,
  ExperienceDto,
  ProfileHeaderDto,
  UpdateAddressesDto,
  UpdateMediaCaptionDto,
  UploadMediaDto,
} from "./dto/coach-profile.dto";

@Injectable()
export class CoachProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly storage: StorageService,
  ) {}

  private assertCoach(user: UserWithProfiles) {
    if (user.role !== "COACH")
      throw new ForbiddenException("Coach account required");
  }

  private requireCoachProfileId(user: UserWithProfiles): string {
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
  async updateHeader(user: UserWithProfiles, input: ProfileHeaderDto) {
    const profileId = this.requireCoachProfileId(user);

    if (input.cityId) {
      await this.catalog.requireActiveCity(input.cityId);
    }

    return this.prisma.coachProfile.update({
      where: { id: profileId },
      data: {
        ...(input.cityId !== undefined && {
          cityId: input.cityId || null,
        }),
        ...(input.headline !== undefined && {
          headline: optionalString(input.headline),
        }),
      },
    });
  }

  /** Shared by uploadAvatar/uploadCoverImage — uploads the file, deletes the object it replaces, and writes the new path. */
  private async replaceProfileImage(
    user: UserWithProfiles,
    folder: "avatar" | "cover",
    file: Express.Multer.File,
  ) {
    const profileId = this.requireCoachProfileId(user);
    const previousPath =
      folder === "avatar"
        ? (user.coachProfile?.avatarPath ?? null)
        : (user.coachProfile?.coverImagePath ?? null);

    const path = await this.storage.uploadFile(file.buffer, {
      profileId,
      profileType: "coach",
      folder,
      mimetype: file.mimetype,
    });

    const updated = await this.prisma.coachProfile.update({
      where: { id: profileId },
      data:
        folder === "avatar" ? { avatarPath: path } : { coverImagePath: path },
    });

    await this.storage.deleteFile(previousPath);
    return updated;
  }

  uploadAvatar(user: UserWithProfiles, file: Express.Multer.File) {
    return this.replaceProfileImage(user, "avatar", file);
  }

  uploadCoverImage(user: UserWithProfiles, file: Express.Multer.File) {
    return this.replaceProfileImage(user, "cover", file);
  }

  /** Shared by removeAvatar/removeCoverImage — clears the DB path and deletes the GCS object. */
  private async removeProfileImage(
    user: UserWithProfiles,
    folder: "avatar" | "cover",
  ) {
    const profileId = this.requireCoachProfileId(user);
    const previousPath =
      folder === "avatar"
        ? (user.coachProfile?.avatarPath ?? null)
        : (user.coachProfile?.coverImagePath ?? null);

    const updated = await this.prisma.coachProfile.update({
      where: { id: profileId },
      data:
        folder === "avatar" ? { avatarPath: null } : { coverImagePath: null },
    });

    await this.storage.deleteFile(previousPath);
    return updated;
  }

  removeAvatar(user: UserWithProfiles) {
    return this.removeProfileImage(user, "avatar");
  }

  removeCoverImage(user: UserWithProfiles) {
    return this.removeProfileImage(user, "cover");
  }

  /** Uploads/replaces the coach's resume, keeping the original filename for display. */
  async uploadResume(user: UserWithProfiles, file: Express.Multer.File) {
    const profileId = this.requireCoachProfileId(user);
    const previousPath = user.coachProfile?.resumePath ?? null;

    const path = await this.storage.uploadFile(file.buffer, {
      profileId,
      profileType: "coach",
      folder: "resume",
      mimetype: file.mimetype,
    });

    const updated = await this.prisma.coachProfile.update({
      where: { id: profileId },
      data: { resumePath: path, resumeFileName: file.originalname },
    });

    await this.storage.deleteFile(previousPath);
    return updated;
  }

  async removeResume(user: UserWithProfiles) {
    const profileId = this.requireCoachProfileId(user);
    const previousPath = user.coachProfile?.resumePath ?? null;

    const updated = await this.prisma.coachProfile.update({
      where: { id: profileId },
      data: { resumePath: null, resumeFileName: null },
    });

    await this.storage.deleteFile(previousPath);
    return updated;
  }

  // ---------------------------------------------------------------------
  // Sports — a coach can teach several; exactly one is primary whenever
  // they have at least one. That invariant is enforced here, not in the
  // DB: adding a coach's first sport always makes it primary; making any
  // other sport primary demotes the rest in the same transaction; you
  // can't un-primary a sport except by making a different one primary;
  // deleting the primary promotes the next one (by sortOrder) if any remain.
  // ---------------------------------------------------------------------

  async addSport(user: UserWithProfiles, input: CoachSportDto) {
    const profileId = this.requireCoachProfileId(user);
    await this.catalog.requireActiveSport(input.sportId);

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
          sportId: input.sportId,
          experienceYears: input.experienceYears,
          pricePerSession: input.pricePerSession,
          isPrimary: makePrimary,
          sortOrder: existingCount,
        },
        include: { sport: true },
      });
    });
  }

  async updateSport(user: UserWithProfiles, id: string, input: CoachSportDto) {
    const profileId = this.requireCoachProfileId(user);
    const existing = await this.prisma.coachSport.findFirst({
      where: { id, coachProfileId: profileId },
    });
    if (!existing) throw new NotFoundException("Sport not found");

    await this.catalog.requireActiveSport(input.sportId);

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
          sportId: input.sportId,
          experienceYears: input.experienceYears,
          pricePerSession: input.pricePerSession,
          ...(makePrimary ? { isPrimary: true } : {}),
        },
        include: { sport: true },
      });
    });
  }

  async deleteSport(user: UserWithProfiles, id: string) {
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

  async updateBio(user: UserWithProfiles, bio: string) {
    const profileId = this.requireCoachProfileId(user);

    return this.prisma.coachProfile.update({
      where: { id: profileId },
      data: { bio: optionalString(bio) },
    });
  }

  async updateAddresses(user: UserWithProfiles, input: UpdateAddressesDto) {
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

  async updateSkills(user: UserWithProfiles, skills: string[]) {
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

  async addExperience(user: UserWithProfiles, input: ExperienceDto) {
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
    user: UserWithProfiles,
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

  async deleteExperience(user: UserWithProfiles, id: string) {
    const profileId = this.requireCoachProfileId(user);
    await this.prisma.coachExperience.deleteMany({
      where: { id, coachProfileId: profileId },
    });
  }

  // ---------------------------------------------------------------------
  // Certifications
  // ---------------------------------------------------------------------

  async addCertification(user: UserWithProfiles, input: CertificationDto) {
    const profileId = this.requireCoachProfileId(user);
    const sortOrder = await this.prisma.coachCertification.count({
      where: { coachProfileId: profileId },
    });

    return this.prisma.coachCertification.create({
      data: {
        coachProfileId: profileId,
        title: input.title,
        issuer: optionalString(input.issuer),
        issueYear: input.issueYear ?? null,
        credentialUrl: optionalString(input.credentialUrl),
        sortOrder,
      },
    });
  }

  async updateCertification(
    user: UserWithProfiles,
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
        issuer: optionalString(input.issuer),
        issueYear: input.issueYear ?? null,
        credentialUrl: optionalString(input.credentialUrl),
      },
    });
  }

  async deleteCertification(user: UserWithProfiles, id: string) {
    const profileId = this.requireCoachProfileId(user);
    await this.prisma.coachCertification.deleteMany({
      where: { id, coachProfileId: profileId },
    });
  }

  // ---------------------------------------------------------------------
  // Achievements
  // ---------------------------------------------------------------------

  async addAchievement(user: UserWithProfiles, input: AchievementDto) {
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
    user: UserWithProfiles,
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

  async deleteAchievement(user: UserWithProfiles, id: string) {
    const profileId = this.requireCoachProfileId(user);
    await this.prisma.coachAchievement.deleteMany({
      where: { id, coachProfileId: profileId },
    });
  }

  // ---------------------------------------------------------------------
  // Media gallery
  // ---------------------------------------------------------------------

  async uploadMediaItem(
    user: UserWithProfiles,
    input: UploadMediaDto,
    file: Express.Multer.File,
  ) {
    const profileId = this.requireCoachProfileId(user);
    const sortOrder = await this.prisma.coachMediaItem.count({
      where: { coachProfileId: profileId },
    });

    const path = await this.storage.uploadFile(file.buffer, {
      profileId,
      profileType: "coach",
      folder: "media",
      mimetype: file.mimetype,
    });

    return this.prisma.coachMediaItem.create({
      data: {
        coachProfileId: profileId,
        path,
        type: input.type,
        caption: optionalString(input.caption),
        sortOrder,
      },
    });
  }

  async updateMediaCaption(
    user: UserWithProfiles,
    id: string,
    input: UpdateMediaCaptionDto,
  ) {
    const profileId = this.requireCoachProfileId(user);
    const existing = await this.prisma.coachMediaItem.findFirst({
      where: { id, coachProfileId: profileId },
    });
    if (!existing) throw new NotFoundException("Media item not found");

    return this.prisma.coachMediaItem.update({
      where: { id },
      data: { caption: optionalString(input.caption) },
    });
  }

  async deleteMediaItem(user: UserWithProfiles, id: string) {
    const profileId = this.requireCoachProfileId(user);
    const existing = await this.prisma.coachMediaItem.findFirst({
      where: { id, coachProfileId: profileId },
    });
    if (!existing) return;

    await this.prisma.coachMediaItem.delete({ where: { id } });
    await this.storage.deleteFile(existing.path);
  }
}
