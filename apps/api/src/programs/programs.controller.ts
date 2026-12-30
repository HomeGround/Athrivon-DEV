import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { OptionalAuth } from "../auth/decorators/optional-auth.decorator";
import { SupabaseAuth } from "../auth/decorators/supabase-auth.decorator";
import type { AuthenticatedRequest } from "../auth/guards/supabase-auth.guard";
import type { MaybeAuthenticatedRequest } from "../auth/guards/optional-auth.guard";
import { HomeQueryDto, ListProgramsQueryDto } from "./dto/programs.dto";
import { ProgramsService } from "./programs.service";

/** What athletes browse. Public; a signed-in person also sees their bookmarks. */
@Controller("programs")
export class ProgramsController {
  constructor(private readonly programs: ProgramsService) {}

  @Get()
  @OptionalAuth()
  list(
    @Req() req: MaybeAuthenticatedRequest,
    @Query() query: ListProgramsQueryDto,
  ) {
    return this.programs.list(query, req.user);
  }

  // Before ":id" so "home" isn't read as an id.
  @Get("home")
  @OptionalAuth()
  home(@Req() req: MaybeAuthenticatedRequest, @Query() query: HomeQueryDto) {
    return this.programs.home(query, req.user);
  }

  @Get(":id")
  @OptionalAuth()
  detail(
    @Req() req: MaybeAuthenticatedRequest,
    @Param("id") id: string,
    @Query("athleteProfileId") athleteProfileId?: string,
  ) {
    return this.programs.detail(id, req.user, athleteProfileId);
  }

  @Post(":id/save")
  @SupabaseAuth()
  save(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.programs.save(req.user, id);
  }

  @Delete(":id/save")
  @SupabaseAuth()
  unsave(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.programs.unsave(req.user, id);
  }
}
