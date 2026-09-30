import { Body, Controller, Get, Patch, Req } from "@nestjs/common";
import { SupabaseAuth } from "../auth/decorators/supabase-auth.decorator";
import type { AuthenticatedRequest } from "../auth/guards/supabase-auth.guard";
import { StorageService } from "../storage/storage.service";
import { UpdateMobileDto } from "./dto/update-mobile.dto";
import type { UserWithProfiles } from "./users.service";
import { UsersService } from "./users.service";

@Controller("users")
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly storage: StorageService,
  ) {}

  // req.user / updateMobile's result always carry the coach/venue profile's
  // raw stored paths (avatarPath/coverImagePath/logoPath/mediaItems[].path)
  // — this maps them to display URLs before they leave the API, same as
  // every profile-returning endpoint in coach-profile.controller.ts and
  // venue-profile.controller.ts.
  private withResolvedUrls(user: UserWithProfiles) {
    const coachProfile = (() => {
      if (!user.coachProfile) return user.coachProfile;
      const { mediaItems, ...profile } = user.coachProfile;
      return {
        ...this.storage.withProfileUrls(profile),
        mediaItems: mediaItems.map((item) =>
          this.storage.withMediaItemUrl(item),
        ),
      };
    })();

    const venueProfile = (() => {
      if (!user.venueProfile) return user.venueProfile;
      const { mediaItems, ...profile } = user.venueProfile;
      return {
        ...this.storage.withVenueProfileUrls(profile),
        mediaItems: mediaItems.map((item) =>
          this.storage.withMediaItemUrl(item),
        ),
      };
    })();

    const athleteProfiles = user.athleteProfiles.map((profile) =>
      this.storage.withAthleteProfileUrl(profile),
    );

    return { ...user, athleteProfiles, coachProfile, venueProfile };
  }

  @Get("me")
  @SupabaseAuth()
  me(@Req() req: AuthenticatedRequest) {
    return this.withResolvedUrls(req.user);
  }

  @Patch("mobile")
  @SupabaseAuth()
  async updateMobile(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateMobileDto,
  ) {
    const user = await this.usersService.updateMobile(req.user, body.mobile);
    return this.withResolvedUrls(user);
  }
}
