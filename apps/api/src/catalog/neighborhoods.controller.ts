import { Controller, Get } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

// Public — no auth required, same reasoning as sports/cities: needed by the
// unauthenticated Elite Coaches directory's Neighborhood filter.
@Controller("neighborhoods")
export class NeighborhoodsController {
  constructor(private readonly service: CatalogService) {}

  @Get()
  list() {
    return this.service.listNeighborhoods();
  }
}
