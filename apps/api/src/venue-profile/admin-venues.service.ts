import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { CatalogService } from "../catalog/catalog.service";
import { PrismaService } from "../prisma/prisma.service";
import type { LinkVenueCommunityDto } from "./dto/venue-profile.dto";
import { linkedCommunity, rethrowCommunityTaken } from "./venue-community";

/** The admin's queue of venues whose community wasn't in the catalog. */
@Injectable()
export class AdminVenuesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
  ) {}

  async communityRequests() {
    const venues = await this.prisma.venueProfile.findMany({
      where: {
        communityId: null,
        communityReviewRequestedAt: { not: null },
      },
      orderBy: { communityReviewRequestedAt: "asc" },
      include: { user: { select: { fullName: true, email: true } } },
    });
    return venues.map((venue) => ({
      venueProfileId: venue.id,
      venueName: venue.user.fullName,
      email: venue.user.email,
      address: venue.addressStreet,
      communityNameEntered: venue.communityNameEntered,
      requestedAt: venue.communityReviewRequestedAt,
    }));
  }

  async linkCommunity(venueProfileId: string, input: LinkVenueCommunityDto) {
    const venue = await this.prisma.venueProfile.findUnique({
      where: { id: venueProfileId },
      select: { id: true },
    });
    if (!venue) throw new NotFoundException("Venue not found");

    const communityId = input.communityId ?? (await this.addCommunity(input));
    const community = await this.catalog.requireActiveCommunity(communityId);
    await this.prisma.venueProfile
      .update({
        where: { id: venueProfileId },
        data: linkedCommunity(community),
      })
      .catch(rethrowCommunityTaken);
    return { venueProfileId, communityId };
  }

  private async addCommunity(input: LinkVenueCommunityDto): Promise<string> {
    const name = input.name?.trim();
    if (!name || !input.neighborhoodId) {
      throw new BadRequestException(
        "Send communityId, or name and neighborhoodId",
      );
    }
    const neighborhood = await this.prisma.neighborhood.findUnique({
      where: { id: input.neighborhoodId },
      select: { id: true },
    });
    if (!neighborhood) throw new NotFoundException("Neighborhood not found");
    try {
      const created = await this.prisma.community.create({
        data: { neighborhoodId: neighborhood.id, name },
      });
      return created.id;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "That community already exists in this neighborhood",
        );
      }
      throw error;
    }
  }
}
