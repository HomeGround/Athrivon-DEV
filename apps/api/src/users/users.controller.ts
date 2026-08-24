import { Body, Controller, Get, Patch, Req } from "@nestjs/common";
import { SupabaseAuth } from "../auth/decorators/supabase-auth.decorator";
import type { AuthenticatedRequest } from "../auth/guards/supabase-auth.guard";
import { StorageService } from "../storage/storage.service";
import { UpdateMobileDto } from "./dto/update-mobile.dto";
import type { UserWithCoachProfile } from "./users.service";
import { UsersService } from "./users.service";

@Controller("users")
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly storage: StorageService,
  ) {}

  // req.user / updateMobile's result always carry the coach profile's raw
  // stored paths (avatarPath/coverImagePath/mediaItems[].path) — this maps
  // them to display URLs before they leave the API, same as every
  // profile-returning endpoint in coach-profile.controller.ts.
  private withResolvedUrls(user: UserWithCoachProfile) {
    if (!user.coachProfile) return user;

    const { mediaItems, ...profile } = user.coachProfile;
    return {
      ...user,
      coachProfile: {
        ...this.storage.withProfileUrls(profile),
        mediaItems: mediaItems.map((item) =>
          this.storage.withMediaItemUrl(item),
        ),
      },
    };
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
