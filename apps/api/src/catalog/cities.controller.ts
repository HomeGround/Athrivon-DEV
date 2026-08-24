import { Controller, Get } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

// Public — no auth required. The city catalog is non-sensitive and needed
// by unauthenticated surfaces too (public coach directory search/filter).
@Controller("cities")
export class CitiesController {
  constructor(private readonly service: CatalogService) {}

  @Get()
  list() {
    return this.service.listCities();
  }
}
