import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  listSports() {
    return this.prisma.sport.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });
  }

  listCities() {
    return this.prisma.city.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });
  }

  /** All active neighborhoods across every city — the web layer filters by the selected city client-side, same as it already does for sports/cities. */
  listNeighborhoods() {
    return this.prisma.neighborhood.findMany({
      where: { isActive: true },
      orderBy: [{ cityId: "asc" }, { sortOrder: "asc" }],
    });
  }

  /** All active communities (apartment complexes etc.) across every neighborhood — a flat catalog for free-text-with-suggestions pickers, same pattern as listNeighborhoods. */
  listCommunities() {
    return this.prisma.community.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });
  }

  /** Minimal public venue directory, for the Elite Coaches "Facility" filter — name comes from the venue account's User.fullName, same join CoachProfile/VenueProfile already need for their own display name. */
  async listVenues() {
    const venues = await this.prisma.venueProfile.findMany({
      include: { user: { select: { fullName: true } } },
      orderBy: { createdAt: "asc" },
    });

    return venues.map(({ id, cityId, user }) => ({
      id,
      name: user.fullName,
      cityId,
    }));
  }

  /** Validates a sport id against the catalog before it's written onto a CoachSport row. */
  async requireActiveSport(sportId: string) {
    const sport = await this.prisma.sport.findFirst({
      where: { id: sportId, isActive: true },
    });
    if (!sport) throw new NotFoundException("Sport not found");
    return sport;
  }

  /** Validates a city id against the catalog before it's written onto a CoachProfile row. */
  async requireActiveCity(cityId: string) {
    const city = await this.prisma.city.findFirst({
      where: { id: cityId, isActive: true },
    });
    if (!city) throw new NotFoundException("City not found");
    return city;
  }

  /** Validates a community id before it's written onto an AthleteProfile row. */
  async requireActiveCommunity(communityId: string) {
    const community = await this.prisma.community.findFirst({
      where: { id: communityId, isActive: true },
      include: { neighborhood: { select: { cityId: true } } },
    });
    if (!community) throw new NotFoundException("Community not found");
    return community;
  }
}
