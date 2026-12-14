import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { ChangeRequestStatus } from "@prisma/client";
import { AdminAuth } from "../auth/decorators/admin-auth.decorator";
import type { AuthenticatedRequest } from "../auth/guards/supabase-auth.guard";
import { StorageService } from "../storage/storage.service";
import {
  UPLOAD_INTERCEPTOR_LIMITS,
  validateAdminDocument,
} from "../storage/upload-validation";
import { ChangeRequestsService } from "./change-requests.service";
import { CurriculaService } from "./curricula.service";
import {
  AdminChangeRequestQueryDto,
  DecideChangeRequestDto,
} from "./dto/change-request.dto";
import {
  AssignCoachDto,
  CoachSearchQueryDto,
  CreateCurriculumDto,
  CreateLevelDto,
  ReleaseLevelsDto,
  ReorderLevelsDto,
  ReplaceSkillsDto,
  UpdateCurriculumDto,
  UpdateLevelDto,
} from "./dto/curricula.dto";

// ---------------------------------------------------------------------------
// /api/admin/curricula — a sport's curriculum and its levels
// ---------------------------------------------------------------------------
@Controller("admin/curricula")
@AdminAuth()
export class AdminCurriculaController {
  constructor(private readonly curricula: CurriculaService) {}

  /** Curricula cards + the "N change requests waiting" banner. ?includeArchived=true to see archived ones. */
  @Get()
  list(@Query("includeArchived") includeArchived?: string) {
    return this.curricula.list(includeArchived === "true");
  }

  /** Sports for the "New curriculum" picker, with the id of the sport's existing curriculum if it has one. */
  @Get("sports")
  sports() {
    return this.curricula.listSports();
  }

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() body: CreateCurriculumDto) {
    return this.curricula.create(req.user.id, body);
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.curricula.get(id);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() body: UpdateCurriculumDto) {
    return this.curricula.update(id, body);
  }

  @Post(":id/archive")
  @HttpCode(200)
  archive(@Param("id") id: string) {
    return this.curricula.archive(id);
  }

  @Post(":id/levels")
  createLevel(@Param("id") id: string, @Body() body: CreateLevelDto) {
    return this.curricula.createLevel(id, body);
  }

  /** New order for ALL levels (drag to reorder). Renumbers them 1..n. */
  @Put(":id/levels/order")
  reorderLevels(@Param("id") id: string, @Body() body: ReorderLevelsDto) {
    return this.curricula.reorderLevels(id, body.levelIds);
  }

  /** Release chosen levels to coaches. All-or-nothing; 400 LEVELS_NOT_READY lists what's missing. */
  @Post(":id/release")
  @HttpCode(200)
  release(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: ReleaseLevelsDto,
  ) {
    return this.curricula.release(req.user.id, id, body.levelIds);
  }
}

// ---------------------------------------------------------------------------
// /api/admin/levels — one level: details, skills, release state, coaches
// ---------------------------------------------------------------------------
@Controller("admin/levels")
@AdminAuth()
export class AdminLevelsController {
  constructor(private readonly curricula: CurriculaService) {}

  @Get(":id")
  get(@Param("id") id: string) {
    return this.curricula.getLevel(id);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() body: UpdateLevelDto) {
    return this.curricula.updateLevel(id, body);
  }

  /** Draft levels with nothing attached only. */
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.curricula.deleteLevel(id);
  }

  /** The body IS the level's new skill list, in order. */
  @Put(":id/skills")
  replaceSkills(@Param("id") id: string, @Body() body: ReplaceSkillsDto) {
    return this.curricula.replaceSkills(id, body);
  }

  /** Back to draft (not once a coach has published it). */
  @Post(":id/unrelease")
  @HttpCode(200)
  unrelease(@Param("id") id: string) {
    return this.curricula.unrelease(id);
  }

  @Post(":id/coaches")
  assignCoach(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: AssignCoachDto,
  ) {
    return this.curricula.assignCoach(req.user.id, id, body);
  }

  @Delete(":id/coaches/:coachProfileId")
  unassignCoach(
    @Param("id") id: string,
    @Param("coachProfileId") coachProfileId: string,
  ) {
    return this.curricula.unassignCoach(id, coachProfileId);
  }
}

// ---------------------------------------------------------------------------
// /api/admin/coaches — picker for assigning coaches to levels
// ---------------------------------------------------------------------------
@Controller("admin/coaches")
@AdminAuth()
export class AdminCoachesController {
  constructor(private readonly curricula: CurriculaService) {}

  @Get()
  search(@Query() query: CoachSearchQueryDto) {
    return this.curricula.searchCoaches(query);
  }
}

// ---------------------------------------------------------------------------
// /api/admin/change-requests — coaches asking to adjust a level
// ---------------------------------------------------------------------------
@Controller("admin/change-requests")
@AdminAuth()
export class AdminChangeRequestsController {
  constructor(private readonly changeRequests: ChangeRequestsService) {}

  /** ?status=WAITING|RETURNED|APPROVED. Includes the counts for the filter chips. */
  @Get()
  list(@Query() query: AdminChangeRequestQueryDto) {
    return this.changeRequests.listForAdmin(
      query.status as ChangeRequestStatus | undefined,
    );
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.changeRequests.getForAdmin(id);
  }

  /** Approve (creates the coach's next version from the accepted changes) or send back with a note. */
  @Post(":id/decision")
  @HttpCode(200)
  decide(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: DecideChangeRequestDto,
  ) {
    return this.changeRequests.decide(req.user, id, body);
  }
}

// ---------------------------------------------------------------------------
// /api/admin/uploads — working documents (the only import route for now)
// ---------------------------------------------------------------------------
@Controller("admin/uploads")
@AdminAuth()
export class AdminUploadsController {
  constructor(private readonly storage: StorageService) {}

  /**
   * Stores a curriculum document (PDF / Word / PowerPoint, max 25MB) and
   * returns where it is. Nothing reads it yet — automatic filling of levels
   * and skills from the file comes later.
   */
  @Post("curriculum-document")
  @UseInterceptors(
    FileInterceptor("file", { limits: UPLOAD_INTERCEPTOR_LIMITS }),
  )
  async uploadCurriculumDocument(@UploadedFile() file?: Express.Multer.File) {
    validateAdminDocument(file);
    const path = await this.storage.uploadAdminDocument(file.buffer, {
      folder: "curricula",
      mimetype: file.mimetype,
    });
    return {
      path,
      url: this.storage.buildPublicUrl(path),
      fileName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    };
  }
}
