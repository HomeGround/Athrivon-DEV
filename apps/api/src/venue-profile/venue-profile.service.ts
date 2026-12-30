import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { CatalogService } from "../catalog/catalog.service";
import { optionalString } from "../common/optional-string";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import type { UserWithProfiles } from "../users/users.service";
import {
  communityToReview,
  linkedCommunity,
  rethrowCommunityTaken,
} from "./venue-community";
import type {
  UpdateCommunityDto,
  AddFacilityIssueDto,
  ProfileHeaderDto,
  SetFacilityAvailabilityDto,
  UpdateAddressDto,
  UpdateFacilityIssueStatusDto,
  UploadMediaDto,
  UpdateMediaCaptionDto,
  VenueSportFacilityDto,
  VenueSportDto,
} from "./dto/venue-profile.dto";

@Injectable()
export class VenueProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly storage: StorageService,
  ) {}

  private assertVenue(user: UserWithProfiles) {
    if (user.role !== "VENUE")
      throw new ForbiddenException("Venue account required");
  }

  private requireVenueProfileId(user: UserWithProfiles): string {
    this.assertVenue(user);
    if (!user.venueProfile)
      throw new NotFoundException("Profile not created yet");
    return user.venueProfile.id;
  }

  // ---------------------------------------------------------------------
  // Header
  // ---------------------------------------------------------------------

  async updateHeader(user: UserWithProfiles, input: ProfileHeaderDto) {
    const profileId = this.requireVenueProfileId(user);

    if (input.cityId) {
      await this.catalog.requireActiveCity(input.cityId);
    }

    return this.prisma.venueProfile.update({
      where: { id: profileId },
      data: {
        ...(input.cityId !== undefined && {
          cityId: input.cityId || null,
        }),
      },
    });
  }

  async updateCommunity(user: UserWithProfiles, input: UpdateCommunityDto) {
    const profileId = this.requireVenueProfileId(user);
    const name = input.communityName?.trim();
    if (!input.communityId && !name) {
      throw new BadRequestException("Choose a community or type its name");
    }
    const data = input.communityId
      ? linkedCommunity(
          await this.catalog.requireActiveCommunity(input.communityId),
        )
      : communityToReview(name as string);

    return this.prisma.venueProfile
      .update({ where: { id: profileId }, data })
      .catch(rethrowCommunityTaken);
  }

  /** Shared by uploadLogo/uploadCoverImage — uploads the file, deletes the object it replaces, and writes the new path. */
  private async replaceProfileImage(
    user: UserWithProfiles,
    folder: "avatar" | "cover",
    file: Express.Multer.File,
  ) {
    const profileId = this.requireVenueProfileId(user);
    const previousPath =
      folder === "avatar"
        ? (user.venueProfile?.logoPath ?? null)
        : (user.venueProfile?.coverImagePath ?? null);

    const path = await this.storage.uploadFile(file.buffer, {
      profileId,
      profileType: "venue",
      folder,
      mimetype: file.mimetype,
    });

    const updated = await this.prisma.venueProfile.update({
      where: { id: profileId },
      data: folder === "avatar" ? { logoPath: path } : { coverImagePath: path },
    });

    await this.storage.deleteFile(previousPath);
    return updated;
  }

  uploadLogo(user: UserWithProfiles, file: Express.Multer.File) {
    return this.replaceProfileImage(user, "avatar", file);
  }

  uploadCoverImage(user: UserWithProfiles, file: Express.Multer.File) {
    return this.replaceProfileImage(user, "cover", file);
  }

  /** Shared by removeLogo/removeCoverImage — clears the DB path and deletes the GCS object. */
  private async removeProfileImage(
    user: UserWithProfiles,
    folder: "avatar" | "cover",
  ) {
    const profileId = this.requireVenueProfileId(user);
    const previousPath =
      folder === "avatar"
        ? (user.venueProfile?.logoPath ?? null)
        : (user.venueProfile?.coverImagePath ?? null);

    const updated = await this.prisma.venueProfile.update({
      where: { id: profileId },
      data: folder === "avatar" ? { logoPath: null } : { coverImagePath: null },
    });

    await this.storage.deleteFile(previousPath);
    return updated;
  }

  removeLogo(user: UserWithProfiles) {
    return this.removeProfileImage(user, "avatar");
  }

  removeCoverImage(user: UserWithProfiles) {
    return this.removeProfileImage(user, "cover");
  }

  async updateDescription(user: UserWithProfiles, description: string) {
    const profileId = this.requireVenueProfileId(user);

    return this.prisma.venueProfile.update({
      where: { id: profileId },
      data: { description: optionalString(description) },
    });
  }

  async updateAddress(user: UserWithProfiles, input: UpdateAddressDto) {
    const profileId = this.requireVenueProfileId(user);

    return this.prisma.venueProfile.update({
      where: { id: profileId },
      data: {
        addressStreet: optionalString(input.addressStreet),
        addressLocality: optionalString(input.addressLocality),
        addressCity: optionalString(input.addressCity),
        addressState: optionalString(input.addressState),
        addressCountry: optionalString(input.addressCountry),
        addressZipcode: optionalString(input.addressZipcode),
      },
    });
  }

  async updateAmenities(user: UserWithProfiles, amenities: string[]) {
    const profileId = this.requireVenueProfileId(user);

    const cleaned = Array.from(
      new Set(amenities.map((item) => item.trim()).filter(Boolean)),
    ).slice(0, 30);

    return this.prisma.venueProfile.update({
      where: { id: profileId },
      data: { amenities: cleaned },
    });
  }

  // ---------------------------------------------------------------------
  // Sports supported — unlike a coach's sports, there's no "primary" sport
  // concept here; just which sports the venue supports, with a price/hour.
  // Individual facilities (location, condition, hours, issues) live underneath
  // each sport — see the Facilities section below.
  // ---------------------------------------------------------------------

  async addSport(user: UserWithProfiles, input: VenueSportDto) {
    const profileId = this.requireVenueProfileId(user);
    await this.catalog.requireActiveSport(input.sportId);

    const sortOrder = await this.prisma.venueSport.count({
      where: { venueProfileId: profileId },
    });

    return this.prisma.venueSport.create({
      data: {
        venueProfileId: profileId,
        sportId: input.sportId,
        rentPerHour: input.rentPerHour,
        sortOrder,
      },
      include: {
        sport: true,
        facilities: { include: { availability: true, issues: true } },
      },
    });
  }

  async updateSport(user: UserWithProfiles, id: string, input: VenueSportDto) {
    const profileId = this.requireVenueProfileId(user);
    const existing = await this.prisma.venueSport.findFirst({
      where: { id, venueProfileId: profileId },
    });
    if (!existing) throw new NotFoundException("Sport not found");

    await this.catalog.requireActiveSport(input.sportId);

    return this.prisma.venueSport.update({
      where: { id },
      data: {
        sportId: input.sportId,
        rentPerHour: input.rentPerHour,
      },
      include: {
        sport: true,
        facilities: { include: { availability: true, issues: true } },
      },
    });
  }

  async deleteSport(user: UserWithProfiles, id: string) {
    const profileId = this.requireVenueProfileId(user);
    await this.prisma.venueSport.deleteMany({
      where: { id, venueProfileId: profileId },
    });
  }

  private async requireOwnedVenueSport(
    user: UserWithProfiles,
    sportId: string,
  ) {
    const profileId = this.requireVenueProfileId(user);
    const existing = await this.prisma.venueSport.findFirst({
      where: { id: sportId, venueProfileId: profileId },
    });
    if (!existing) throw new NotFoundException("Amenity not found");
    return existing;
  }

  // ---------------------------------------------------------------------
  // Facilities — one physical facility instance per sport, each with its
  // own location, condition, weekly hours, and issue log.
  // ---------------------------------------------------------------------

  private async requireOwnedFacility(
    user: UserWithProfiles,
    sportId: string,
    facilityId: string,
  ) {
    await this.requireOwnedVenueSport(user, sportId);
    const existing = await this.prisma.venueSportFacility.findFirst({
      where: { id: facilityId, venueSportId: sportId },
    });
    if (!existing) throw new NotFoundException("Facility not found");
    return existing;
  }

  async addFacility(
    user: UserWithProfiles,
    sportId: string,
    input: VenueSportFacilityDto,
  ) {
    await this.requireOwnedVenueSport(user, sportId);

    const sortOrder = await this.prisma.venueSportFacility.count({
      where: { venueSportId: sportId },
    });

    return this.prisma.venueSportFacility.create({
      data: {
        venueSportId: sportId,
        label: input.label.trim(),
        locationLabel: optionalString(input.locationLabel ?? undefined),
        ...(input.condition && { condition: input.condition }),
        sortOrder,
      },
      include: { availability: true, issues: true },
    });
  }

  async updateFacility(
    user: UserWithProfiles,
    sportId: string,
    facilityId: string,
    input: VenueSportFacilityDto,
  ) {
    await this.requireOwnedFacility(user, sportId, facilityId);

    return this.prisma.venueSportFacility.update({
      where: { id: facilityId },
      data: {
        label: input.label.trim(),
        locationLabel: optionalString(input.locationLabel ?? undefined),
        ...(input.condition && { condition: input.condition }),
      },
      include: { availability: true, issues: true },
    });
  }

  async deleteFacility(
    user: UserWithProfiles,
    sportId: string,
    facilityId: string,
  ) {
    await this.requireOwnedVenueSport(user, sportId);
    await this.prisma.venueSportFacility.deleteMany({
      where: { id: facilityId, venueSportId: sportId },
    });
  }

  // ---------------------------------------------------------------------
  // Weekly availability — one row per (facility, weekday), upserted as a
  // batch so the venue can set/replace a facility's whole week in one save.
  // ---------------------------------------------------------------------

  async setFacilityAvailability(
    user: UserWithProfiles,
    sportId: string,
    facilityId: string,
    input: SetFacilityAvailabilityDto,
  ) {
    await this.requireOwnedFacility(user, sportId, facilityId);

    await this.prisma.$transaction(
      input.days.map((day) =>
        this.prisma.venueSportAvailability.upsert({
          where: {
            venueFacilityId_weekday: {
              venueFacilityId: facilityId,
              weekday: day.weekday,
            },
          },
          create: {
            venueFacilityId: facilityId,
            weekday: day.weekday,
            openTime: optionalString(day.openTime ?? undefined),
            closeTime: optionalString(day.closeTime ?? undefined),
            isClosed: day.isClosed ?? false,
          },
          update: {
            openTime: optionalString(day.openTime ?? undefined),
            closeTime: optionalString(day.closeTime ?? undefined),
            isClosed: day.isClosed ?? false,
          },
        }),
      ),
    );

    return this.prisma.venueSportAvailability.findMany({
      where: { venueFacilityId: facilityId },
    });
  }

  // ---------------------------------------------------------------------
  // Issue log — a running maintenance history per facility, not a single
  // overwritten status field.
  // ---------------------------------------------------------------------

  async addFacilityIssue(
    user: UserWithProfiles,
    sportId: string,
    facilityId: string,
    input: AddFacilityIssueDto,
  ) {
    await this.requireOwnedFacility(user, sportId, facilityId);

    return this.prisma.venueSportIssue.create({
      data: {
        venueFacilityId: facilityId,
        reportedById: user.id,
        description: input.description,
      },
    });
  }

  async updateFacilityIssueStatus(
    user: UserWithProfiles,
    sportId: string,
    facilityId: string,
    issueId: string,
    input: UpdateFacilityIssueStatusDto,
  ) {
    await this.requireOwnedFacility(user, sportId, facilityId);
    const existing = await this.prisma.venueSportIssue.findFirst({
      where: { id: issueId, venueFacilityId: facilityId },
    });
    if (!existing) throw new NotFoundException("Issue not found");

    return this.prisma.venueSportIssue.update({
      where: { id: issueId },
      data: {
        status: input.status,
        resolvedAt: input.status === "RESOLVED" ? new Date() : null,
      },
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
    const profileId = this.requireVenueProfileId(user);
    const sortOrder = await this.prisma.venueMediaItem.count({
      where: { venueProfileId: profileId },
    });

    const path = await this.storage.uploadFile(file.buffer, {
      profileId,
      profileType: "venue",
      folder: "media",
      mimetype: file.mimetype,
    });

    return this.prisma.venueMediaItem.create({
      data: {
        venueProfileId: profileId,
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
    const profileId = this.requireVenueProfileId(user);
    const existing = await this.prisma.venueMediaItem.findFirst({
      where: { id, venueProfileId: profileId },
    });
    if (!existing) throw new NotFoundException("Media item not found");

    return this.prisma.venueMediaItem.update({
      where: { id },
      data: { caption: optionalString(input.caption) },
    });
  }

  async deleteMediaItem(user: UserWithProfiles, id: string) {
    const profileId = this.requireVenueProfileId(user);
    const existing = await this.prisma.venueMediaItem.findFirst({
      where: { id, venueProfileId: profileId },
    });
    if (!existing) return;

    await this.prisma.venueMediaItem.delete({ where: { id } });
    await this.storage.deleteFile(existing.path);
  }
}
