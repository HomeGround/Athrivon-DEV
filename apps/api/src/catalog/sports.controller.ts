import { Controller, Get } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

// Public — no auth required. The sport catalog is non-sensitive and needed
// by unauthenticated surfaces too (public coach directory search/filter).
@Controller("sports")
export class SportsController {
  constructor(private readonly service: CatalogService) {}

  @Get()
  list() {
    return this.service.listSports();
  }
}
