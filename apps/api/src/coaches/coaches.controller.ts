import { Controller, Get, Param, Query } from "@nestjs/common";
import { CoachesService } from "./coaches.service";
import { ListCoachesQueryDto } from "./dto/list-coaches.dto";

// Public — no auth required. This is the Elite Coaches directory's backing
// API: a browsing visitor (signed in or not) needs to see every coach and
// filter/sort them, which rules out reusing coach-profile.controller.ts
// (self-only, auth-gated mutations on the logged-in coach's own profile).
@Controller("coaches")
export class CoachesController {
  constructor(private readonly service: CoachesService) {}

  @Get()
  list(@Query() query: ListCoachesQueryDto) {
    return this.service.list(query);
  }

  @Get(":id")
  detail(@Param("id") id: string) {
    return this.service.detail(id);
  }
}
