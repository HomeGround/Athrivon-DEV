import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import type { ChangeRequestStatus } from "@prisma/client";
import { SupabaseAuth } from "../auth/decorators/supabase-auth.decorator";
import type { AuthenticatedRequest } from "../auth/guards/supabase-auth.guard";
import { ChangeRequestsService } from "./change-requests.service";
import { CoachLevelsService } from "./coach-levels.service";
import {
  CoachChangeRequestQueryDto,
  CreateChangeRequestDto,
} from "./dto/change-request.dto";

/** What a coach sees of the levels an admin released to them, and how they ask for changes. */
@Controller("coach-levels")
@SupabaseAuth()
export class CoachLevelsController {
  constructor(
    private readonly levels: CoachLevelsService,
    private readonly changeRequests: ChangeRequestsService,
  ) {}

  @Get()
  list(@Req() req: AuthenticatedRequest) {
    return this.levels.list(req.user);
  }

  // The change-request routes come before ":programId" so they aren't read as an id.
  @Get("change-requests")
  myRequests(
    @Req() req: AuthenticatedRequest,
    @Query() query: CoachChangeRequestQueryDto,
  ) {
    return this.changeRequests.listForCoach(
      req.user,
      query.status as ChangeRequestStatus | undefined,
    );
  }

  @Get("change-requests/:id")
  myRequest(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.changeRequests.getForCoach(req.user, id);
  }

  @Get(":programId")
  get(@Req() req: AuthenticatedRequest, @Param("programId") programId: string) {
    return this.levels.get(req.user, programId);
  }

  /** Go live with the level as-is (or with the coach's approved version). */
  @Post(":programId/publish")
  @HttpCode(200)
  publish(
    @Req() req: AuthenticatedRequest,
    @Param("programId") programId: string,
  ) {
    return this.levels.publish(req.user, programId);
  }

  /** Ask the admin to adjust the level for this coach's batches. */
  @Post(":programId/change-requests")
  requestChange(
    @Req() req: AuthenticatedRequest,
    @Param("programId") programId: string,
    @Body() body: CreateChangeRequestDto,
  ) {
    return this.changeRequests.createForCoach(req.user, programId, body);
  }
}
