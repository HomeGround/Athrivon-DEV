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
  CreateChildProfileDto,
  UpdateAthleteProfileDto,
} from "./dto/athlete-profile.dto";

@Injectable()
export class AthleteProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly storage: StorageService,
  ) {}

  private assertAthlete(user: UserWithProfiles) {
    if (user.role !== "ATHLETE")
      throw new ForbiddenException("Athlete account required");
  }

  /** Ownership check shared by every mutation below — a profile is only ever touched through the owning User's own session, self or child alike. */
  private async requireOwnProfile(user: UserWithProfiles, profileId: string) {
    this.assertAthlete(user);
    const profile = await this.prisma.athleteProfile.findFirst({
      where: { id: profileId, userId: user.id },
    });
    if (!profile) throw new NotFoundException("Profile not found");
    return profile;
  }

  private async sharedUpdateData(input: UpdateAthleteProfileDto) {
    if (input.cityId) await this.catalog.requireActiveCity(input.cityId);
    const community = input.communityId
      ? await this.catalog.requireActiveCommunity(input.communityId)
      : null;

    return {
      ...(input.fullName !== undefined && { fullName: input.fullName }),
      ...(input.dateOfBirth !== undefined && {
        dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
      }),
      ...(input.gender !== undefined && {
        gender: optionalString(input.gender),
      }),
      ...(input.addressStreet !== undefined && {
        addressStreet: optionalString(input.addressStreet),
      }),
      ...(input.addressLocality !== undefined && {
        addressLocality: optionalString(input.addressLocality),
      }),
      ...(input.addressCity !== undefined && {
        addressCity: optionalString(input.addressCity),
      }),
      ...(input.addressState !== undefined && {
        addressState: optionalString(input.addressState),
      }),
      ...(input.addressCountry !== undefined && {
        addressCountry: optionalString(input.addressCountry),
      }),
      ...(input.addressZipcode !== undefined && {
        addressZipcode: optionalString(input.addressZipcode),
      }),
      ...(input.communityVenueName !== undefined && {
        communityVenueName: optionalString(input.communityVenueName),
      }),
      ...(input.headline !== undefined && {
        headline: optionalString(input.headline),
      }),
      ...(input.cityId !== undefined && { cityId: input.cityId || null }),
      ...(input.communityId !== undefined && {
        communityId: input.communityId || null,
      }),
      // The picked community also settles its name and city.
      ...(community && {
        communityVenueName: community.name,
        cityId: community.neighborhood.cityId,
      }),
      ...(input.emergencyContact !== undefined && {
        emergencyContact: optionalString(input.emergencyContact),
      }),
      ...(input.emergencyPhone !== undefined && {
        emergencyPhone: optionalString(input.emergencyPhone),
      }),
    };
  }

  list(user: UserWithProfiles) {
    this.assertAthlete(user);
    return this.prisma.athleteProfile.findMany({
      where: { userId: user.id },
      include: { city: true },
      orderBy: [{ isSelf: "desc" }, { createdAt: "asc" }],
    });
  }

  async update(
    user: UserWithProfiles,
    profileId: string,
    input: UpdateAthleteProfileDto,
  ) {
    await this.requireOwnProfile(user, profileId);

    return this.prisma.athleteProfile.update({
      where: { id: profileId },
      data: await this.sharedUpdateData(input),
      include: { city: true },
    });
  }

  /**
   * Adding a child profile is the one thing gated by User.isParent — a
   * plain athlete account (checkbox unticked at signup) has full control
   * over its own single profile (see `update` above) but can never add
   * another. See the note on User.isParent in schema.prisma.
   */
  async addChild(user: UserWithProfiles, input: CreateChildProfileDto) {
    this.assertAthlete(user);
    if (!user.isParent) {
      throw new ForbiddenException(
        "Only parent accounts can add child profiles",
      );
    }

    if (input.cityId) await this.catalog.requireActiveCity(input.cityId);
    const community = input.communityId
      ? await this.catalog.requireActiveCommunity(input.communityId)
      : null;

    return this.prisma.athleteProfile.create({
      data: {
        userId: user.id,
        isSelf: false,
        fullName: input.fullName,
        ...(input.dateOfBirth && { dateOfBirth: new Date(input.dateOfBirth) }),
        gender: optionalString(input.gender),
        addressStreet: optionalString(input.addressStreet),
        addressLocality: optionalString(input.addressLocality),
        addressCity: optionalString(input.addressCity),
        addressState: optionalString(input.addressState),
        addressCountry: optionalString(input.addressCountry),
        addressZipcode: optionalString(input.addressZipcode),
        communityVenueName: optionalString(input.communityVenueName),
        cityId: input.cityId || null,
        communityId: input.communityId || null,
        ...(community && {
          communityVenueName: community.name,
          cityId: community.neighborhood.cityId,
        }),
        emergencyContact: optionalString(input.emergencyContact),
        emergencyPhone: optionalString(input.emergencyPhone),
      },
      include: { city: true },
    });
  }

  async removeChild(user: UserWithProfiles, profileId: string) {
    const profile = await this.requireOwnProfile(user, profileId);
    if (profile.isSelf) {
      throw new ForbiddenException("Cannot remove your own profile");
    }

    await this.prisma.athleteProfile.delete({ where: { id: profileId } });
    await this.storage.deleteFile(profile.avatarPath);
    await this.storage.deleteFile(profile.coverImagePath);
  }

  async uploadAvatar(
    user: UserWithProfiles,
    profileId: string,
    file: Express.Multer.File,
  ) {
    const profile = await this.requireOwnProfile(user, profileId);

    const path = await this.storage.uploadFile(file.buffer, {
      profileId,
      profileType: "athlete",
      folder: "avatar",
      mimetype: file.mimetype,
    });

    const updated = await this.prisma.athleteProfile.update({
      where: { id: profileId },
      data: { avatarPath: path },
      include: { city: true },
    });

    await this.storage.deleteFile(profile.avatarPath);
    return updated;
  }

  async removeAvatar(user: UserWithProfiles, profileId: string) {
    const profile = await this.requireOwnProfile(user, profileId);

    const updated = await this.prisma.athleteProfile.update({
      where: { id: profileId },
      data: { avatarPath: null },
      include: { city: true },
    });

    await this.storage.deleteFile(profile.avatarPath);
    return updated;
  }

  async uploadCoverImage(
    user: UserWithProfiles,
    profileId: string,
    file: Express.Multer.File,
  ) {
    const profile = await this.requireOwnProfile(user, profileId);

    const path = await this.storage.uploadFile(file.buffer, {
      profileId,
      profileType: "athlete",
      folder: "cover",
      mimetype: file.mimetype,
    });

    const updated = await this.prisma.athleteProfile.update({
      where: { id: profileId },
      data: { coverImagePath: path },
      include: { city: true },
    });

    await this.storage.deleteFile(profile.coverImagePath);
    return updated;
  }

  async removeCoverImage(user: UserWithProfiles, profileId: string) {
    const profile = await this.requireOwnProfile(user, profileId);

    const updated = await this.prisma.athleteProfile.update({
      where: { id: profileId },
      data: { coverImagePath: null },
      include: { city: true },
    });

    await this.storage.deleteFile(profile.coverImagePath);
    return updated;
  }
}
