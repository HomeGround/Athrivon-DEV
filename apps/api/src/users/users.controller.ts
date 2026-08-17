import { Body, Controller, Get, Patch, Req } from "@nestjs/common";
import { SupabaseAuth } from "../auth/decorators/supabase-auth.decorator";
import type { AuthenticatedRequest } from "../auth/guards/supabase-auth.guard";
import { UpdateMobileDto } from "./dto/update-mobile.dto";
import { UsersService } from "./users.service";

@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me")
  @SupabaseAuth()
  me(@Req() req: AuthenticatedRequest) {
    return req.user;
  }

  @Patch("mobile")
  @SupabaseAuth()
  updateMobile(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateMobileDto,
  ) {
    return this.usersService.updateMobile(req.user, body.mobile);
  }
}
