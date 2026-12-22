import { Body, Controller, Get, Param, Patch, Post, Req } from "@nestjs/common";
import { AdminAuth } from "../auth/decorators/admin-auth.decorator";
import type { AuthenticatedRequest } from "../auth/guards/supabase-auth.guard";
import { CreatePromoCodeDto, UpdatePromoCodeDto } from "./dto/promo.dto";
import { PromoService } from "./promo.service";

@Controller("admin/promo-codes")
@AdminAuth()
export class AdminPromoController {
  constructor(private readonly promos: PromoService) {}

  @Get()
  list() {
    return this.promos.list();
  }

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() body: CreatePromoCodeDto) {
    return this.promos.create(req.user.id, body);
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.promos.get(id);
  }

  /** Deactivate, extend or tighten a code. The code, kind and value never change. */
  @Patch(":id")
  update(@Param("id") id: string, @Body() body: UpdatePromoCodeDto) {
    return this.promos.update(id, body);
  }
}
