import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { AdminAuth } from "../auth/decorators/admin-auth.decorator";
import { AdminVenuesService } from "./admin-venues.service";
import { LinkVenueCommunityDto } from "./dto/venue-profile.dto";

@Controller("admin/venues")
@AdminAuth()
export class AdminVenuesController {
  constructor(private readonly venues: AdminVenuesService) {}

  @Get("community-requests")
  communityRequests() {
    return this.venues.communityRequests();
  }

  @Post(":id/community")
  linkCommunity(@Param("id") id: string, @Body() body: LinkVenueCommunityDto) {
    return this.venues.linkCommunity(id, body);
  }
}
