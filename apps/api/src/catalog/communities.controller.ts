import { Controller, Get } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

// Public — no auth required, same reasoning as sports/cities/neighborhoods:
// needed by any signed-in profile's "Community/Venue name" picker, which
// is reachable before we'd want to gate it behind a specific role.
@Controller("communities")
export class CommunitiesController {
  constructor(private readonly service: CatalogService) {}

  @Get()
  list() {
    return this.service.listCommunities();
  }
}
