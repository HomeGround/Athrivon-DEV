import { Controller, Get } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

// Public — no auth required, same reasoning as sports/cities: a minimal
// venue directory (id/name/city only) for the Elite Coaches directory's
// Facility filter. Distinct from venue-profile.controller.ts, which is the
// authenticated self-service CRUD surface for a venue's own profile.
@Controller("venues")
export class VenuesController {
  constructor(private readonly service: CatalogService) {}

  @Get()
  list() {
    return this.service.listVenues();
  }
}
