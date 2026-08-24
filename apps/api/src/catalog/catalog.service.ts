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
}
