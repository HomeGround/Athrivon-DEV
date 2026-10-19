import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { SupabaseAuth } from "../auth/decorators/supabase-auth.decorator";
import type { AuthenticatedRequest } from "../auth/guards/supabase-auth.guard";
import { StorageService } from "../storage/storage.service";
import {
  IMAGE_MIME_TYPES,
  UPLOAD_INTERCEPTOR_LIMITS,
  validateUploadFile,
} from "../storage/upload-validation";
import { AthleteProfileService } from "./athlete-profile.service";
import {
  CreateChildProfileDto,
  UpdateAthleteProfileDto,
} from "./dto/athlete-profile.dto";

@Controller("athlete-profile")
@SupabaseAuth()
export class AthleteProfileController {
  constructor(
    private readonly service: AthleteProfileService,
    private readonly storage: StorageService,
  ) {}

  @Get()
  async list(@Req() req: AuthenticatedRequest) {
    const profiles = await this.service.list(req.user);
    return profiles.map((profile) =>
      this.storage.withAthleteProfileUrl(profile),
    );
  }

  @Patch(":profileId")
  async update(
    @Req() req: AuthenticatedRequest,
    @Param("profileId") profileId: string,
    @Body() body: UpdateAthleteProfileDto,
  ) {
    const profile = await this.service.update(req.user, profileId, body);
    return this.storage.withAthleteProfileUrl(profile);
  }

  @Post("children")
  async addChild(
    @Req() req: AuthenticatedRequest,
    @Body() body: CreateChildProfileDto,
  ) {
    const profile = await this.service.addChild(req.user, body);
    return this.storage.withAthleteProfileUrl(profile);
  }

  @Delete(":profileId")
  removeChild(
    @Req() req: AuthenticatedRequest,
    @Param("profileId") profileId: string,
  ) {
    return this.service.removeChild(req.user, profileId);
  }

  @Post(":profileId/avatar")
  @UseInterceptors(
    FileInterceptor("file", { limits: UPLOAD_INTERCEPTOR_LIMITS }),
  )
  async uploadAvatar(
    @Req() req: AuthenticatedRequest,
    @Param("profileId") profileId: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    validateUploadFile(file, IMAGE_MIME_TYPES);
    const profile = await this.service.uploadAvatar(req.user, profileId, file);
    return this.storage.withAthleteProfileUrl(profile);
  }

  @Delete(":profileId/avatar")
  async removeAvatar(
    @Req() req: AuthenticatedRequest,
    @Param("profileId") profileId: string,
  ) {
    const profile = await this.service.removeAvatar(req.user, profileId);
    return this.storage.withAthleteProfileUrl(profile);
  }

  @Post(":profileId/cover")
  @UseInterceptors(
    FileInterceptor("file", { limits: UPLOAD_INTERCEPTOR_LIMITS }),
  )
  async uploadCoverImage(
    @Req() req: AuthenticatedRequest,
    @Param("profileId") profileId: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    validateUploadFile(file, IMAGE_MIME_TYPES);
    const profile = await this.service.uploadCoverImage(
      req.user,
      profileId,
      file,
    );
    return this.storage.withAthleteProfileUrl(profile);
  }

  @Delete(":profileId/cover")
  async removeCoverImage(
    @Req() req: AuthenticatedRequest,
    @Param("profileId") profileId: string,
  ) {
    const profile = await this.service.removeCoverImage(req.user, profileId);
    return this.storage.withAthleteProfileUrl(profile);
  }
}
