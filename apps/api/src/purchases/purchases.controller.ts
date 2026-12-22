import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { SupabaseAuth } from "../auth/decorators/supabase-auth.decorator";
import type { AuthenticatedRequest } from "../auth/guards/supabase-auth.guard";
import { ApplyPromoDto } from "./dto/promo.dto";
import {
  BookSessionsDto,
  CancelSessionDto,
  ConfirmPaymentDto,
  CreatePurchaseDto,
  MyProgramsQueryDto,
  RescheduleSessionDto,
  ScheduleQueryDto,
  SlotsQueryDto,
  TrainingQueryDto,
} from "./dto/purchases.dto";
import { MyService } from "./my.service";
import { PurchasesService } from "./purchases.service";
import { SessionsService } from "./sessions.service";
import { ProgramsService } from "../programs/programs.service";

/** Buying a program and booking its sessions. */
@Controller("purchases")
@SupabaseAuth()
export class PurchasesController {
  constructor(
    private readonly purchases: PurchasesService,
    private readonly sessions: SessionsService,
    private readonly my: MyService,
  ) {}

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() body: CreatePurchaseDto) {
    return this.purchases.create(req.user, body);
  }

  @Get(":id")
  get(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.purchases.present(req.user, id);
  }

  @Post(":id/promo")
  @HttpCode(200)
  applyPromo(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: ApplyPromoDto,
  ) {
    return this.purchases.applyPromo(req.user, id, body.code);
  }

  @Delete(":id/promo")
  removePromo(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.purchases.removePromo(req.user, id);
  }

  /** Opens the payment. The app then runs the gateway's checkout with the order. */
  @Post(":id/pay")
  @HttpCode(200)
  pay(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.purchases.pay(req.user, id);
  }

  @Post(":id/pay/confirm")
  @HttpCode(200)
  confirm(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: ConfirmPaymentDto,
  ) {
    return this.purchases.confirm(req.user, id, body);
  }

  @Get(":id/slots")
  slots(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Query() query: SlotsQueryDto,
  ) {
    return this.sessions.slots(req.user, id, query.from, query.to);
  }

  @Post(":id/sessions")
  book(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: BookSessionsDto,
  ) {
    return this.sessions.book(req.user, id, body.slots);
  }

  @Get(":id/calendar.ics")
  @Header("Content-Type", "text/calendar; charset=utf-8")
  @Header("Content-Disposition", 'attachment; filename="athrivon-sessions.ics"')
  calendar(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.my.calendar(req.user, id);
  }
}

@Controller("sessions")
@SupabaseAuth()
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  @Post(":id/cancel")
  @HttpCode(200)
  cancel(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: CancelSessionDto,
  ) {
    return this.sessions.cancel(req.user, id, body.reason);
  }

  @Post(":id/reschedule")
  @HttpCode(200)
  reschedule(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: RescheduleSessionDto,
  ) {
    return this.sessions.reschedule(req.user, id, body.startAt);
  }
}

/** The signed-in person's own programs, calendar and payments. */
@Controller("my")
@SupabaseAuth()
export class MyController {
  constructor(
    private readonly my: MyService,
    private readonly programs: ProgramsService,
  ) {}

  @Get("programs")
  programsList(
    @Req() req: AuthenticatedRequest,
    @Query() query: MyProgramsQueryDto,
  ) {
    return this.my.programsList(req.user, query.status);
  }

  @Get("schedule")
  schedule(@Req() req: AuthenticatedRequest, @Query() query: ScheduleQueryDto) {
    return this.my.schedule(req.user, query);
  }

  @Get("training")
  training(@Req() req: AuthenticatedRequest, @Query() query: TrainingQueryDto) {
    return this.my.training(req.user, query);
  }

  @Get("payments")
  payments(@Req() req: AuthenticatedRequest) {
    return this.my.payments(req.user);
  }

  @Get("saved-programs")
  saved(@Req() req: AuthenticatedRequest) {
    return this.programs.listSaved(req.user);
  }
}
