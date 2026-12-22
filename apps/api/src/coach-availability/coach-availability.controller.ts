import { Body, Controller, Delete, Get, Param, Put, Req } from "@nestjs/common";
import { SupabaseAuth } from "../auth/decorators/supabase-auth.decorator";
import type { AuthenticatedRequest } from "../auth/guards/supabase-auth.guard";
import { PutAvailabilityDto } from "./availability.dto";
import { CoachAvailabilityService } from "./coach-availability.service";

/** A coach publishes the times athletes can book, week by week. */
@Controller("coach/availability")
@SupabaseAuth()
export class CoachAvailabilityController {
  constructor(private readonly availability: CoachAvailabilityService) {}

  /** The coach's published levels (the ones with bookable time). */
  @Get("programs")
  programs(@Req() req: AuthenticatedRequest) {
    return this.availability.programs(req.user);
  }

  @Get(":programId/weeks/:weekStart")
  getWeek(
    @Req() req: AuthenticatedRequest,
    @Param("programId") programId: string,
    @Param("weekStart") weekStart: string,
  ) {
    return this.availability.getWeek(req.user, programId, weekStart);
  }

  @Put(":programId/weeks/:weekStart")
  putWeek(
    @Req() req: AuthenticatedRequest,
    @Param("programId") programId: string,
    @Param("weekStart") weekStart: string,
    @Body() body: PutAvailabilityDto,
  ) {
    return this.availability.putWeek(
      req.user,
      programId,
      weekStart,
      body.windows,
    );
  }

  @Delete(":programId/weeks/:weekStart")
  clearWeek(
    @Req() req: AuthenticatedRequest,
    @Param("programId") programId: string,
    @Param("weekStart") weekStart: string,
  ) {
    return this.availability.clearWeek(req.user, programId, weekStart);
  }
}
