import {
  Body,
  Controller,
  Delete,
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
  RESUME_MIME_TYPES,
  UPLOAD_INTERCEPTOR_LIMITS,
  VIDEO_MIME_TYPES,
  validateUploadFile,
} from "../storage/upload-validation";
import { CoachProfileService } from "./coach-profile.service";
import {
  AchievementDto,
  CertificationDto,
  CoachSportDto,
  ExperienceDto,
  ProfileHeaderDto,
  UpdateAddressDto,
  UpdateBioDto,
  UpdateCityDto,
  UpdateMediaCaptionDto,
  UpdateServiceableAreasDto,
  UpdateSkillsDto,
  UploadMediaDto,
} from "./dto/coach-profile.dto";

const MEDIA_MIME_TYPES = [...IMAGE_MIME_TYPES, ...VIDEO_MIME_TYPES];

@Controller("coach-profile")
@SupabaseAuth()
export class CoachProfileController {
  constructor(
    private readonly service: CoachProfileService,
    private readonly storage: StorageService,
  ) {}

  @Patch("header")
  async updateHeader(
    @Req() req: AuthenticatedRequest,
    @Body() body: ProfileHeaderDto,
  ) {
    const profile = await this.service.updateHeader(req.user, body);
    return this.storage.withProfileUrls(profile);
  }

  @Patch("city")
  async updateCity(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateCityDto,
  ) {
    const profile = await this.service.updateCity(req.user, body);
    return this.storage.withProfileUrls(profile);
  }

  @Post("header/avatar")
  @UseInterceptors(
    FileInterceptor("file", { limits: UPLOAD_INTERCEPTOR_LIMITS }),
  )
  async uploadAvatar(
    @Req() req: AuthenticatedRequest,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    validateUploadFile(file, IMAGE_MIME_TYPES);
    const profile = await this.service.uploadAvatar(req.user, file);
    return this.storage.withProfileUrls(profile);
  }

  @Delete("header/avatar")
  async removeAvatar(@Req() req: AuthenticatedRequest) {
    const profile = await this.service.removeAvatar(req.user);
    return this.storage.withProfileUrls(profile);
  }

  @Post("header/cover")
  @UseInterceptors(
    FileInterceptor("file", { limits: UPLOAD_INTERCEPTOR_LIMITS }),
  )
  async uploadCoverImage(
    @Req() req: AuthenticatedRequest,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    validateUploadFile(file, IMAGE_MIME_TYPES);
    const profile = await this.service.uploadCoverImage(req.user, file);
    return this.storage.withProfileUrls(profile);
  }

  @Delete("header/cover")
  async removeCoverImage(@Req() req: AuthenticatedRequest) {
    const profile = await this.service.removeCoverImage(req.user);
    return this.storage.withProfileUrls(profile);
  }

  @Post("resume")
  @UseInterceptors(
    FileInterceptor("file", { limits: UPLOAD_INTERCEPTOR_LIMITS }),
  )
  async uploadResume(
    @Req() req: AuthenticatedRequest,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    validateUploadFile(file, RESUME_MIME_TYPES);
    const profile = await this.service.uploadResume(req.user, file);
    return this.storage.withProfileUrls(profile);
  }

  @Delete("resume")
  async removeResume(@Req() req: AuthenticatedRequest) {
    const profile = await this.service.removeResume(req.user);
    return this.storage.withProfileUrls(profile);
  }

  @Post("sports")
  addSport(@Req() req: AuthenticatedRequest, @Body() body: CoachSportDto) {
    return this.service.addSport(req.user, body);
  }

  @Patch("sports/:id")
  updateSport(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: CoachSportDto,
  ) {
    return this.service.updateSport(req.user, id, body);
  }

  @Delete("sports/:id")
  deleteSport(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.service.deleteSport(req.user, id);
  }

  @Patch("bio")
  async updateBio(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateBioDto,
  ) {
    const profile = await this.service.updateBio(req.user, body.bio);
    return this.storage.withProfileUrls(profile);
  }

  @Patch("address")
  async updateAddress(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateAddressDto,
  ) {
    const profile = await this.service.updateAddress(req.user, body);
    return this.storage.withProfileUrls(profile);
  }

  @Patch("serviceable-areas")
  async updateServiceableAreas(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateServiceableAreasDto,
  ) {
    const profile = await this.service.updateServiceableAreas(req.user, body);
    return this.storage.withProfileUrls(profile);
  }

  @Patch("skills")
  async updateSkills(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateSkillsDto,
  ) {
    const profile = await this.service.updateSkills(req.user, body.skills);
    return this.storage.withProfileUrls(profile);
  }

  @Post("experiences")
  addExperience(@Req() req: AuthenticatedRequest, @Body() body: ExperienceDto) {
    return this.service.addExperience(req.user, body);
  }

  @Patch("experiences/:id")
  updateExperience(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: ExperienceDto,
  ) {
    return this.service.updateExperience(req.user, id, body);
  }

  @Delete("experiences/:id")
  deleteExperience(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.service.deleteExperience(req.user, id);
  }

  @Post("certifications")
  addCertification(
    @Req() req: AuthenticatedRequest,
    @Body() body: CertificationDto,
  ) {
    return this.service.addCertification(req.user, body);
  }

  @Patch("certifications/:id")
  updateCertification(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: CertificationDto,
  ) {
    return this.service.updateCertification(req.user, id, body);
  }

  @Delete("certifications/:id")
  deleteCertification(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
  ) {
    return this.service.deleteCertification(req.user, id);
  }

  @Post("achievements")
  addAchievement(
    @Req() req: AuthenticatedRequest,
    @Body() body: AchievementDto,
  ) {
    return this.service.addAchievement(req.user, body);
  }

  @Patch("achievements/:id")
  updateAchievement(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: AchievementDto,
  ) {
    return this.service.updateAchievement(req.user, id, body);
  }

  @Delete("achievements/:id")
  deleteAchievement(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.service.deleteAchievement(req.user, id);
  }

  @Post("media/upload")
  @UseInterceptors(
    FileInterceptor("file", { limits: UPLOAD_INTERCEPTOR_LIMITS }),
  )
  async uploadMediaItem(
    @Req() req: AuthenticatedRequest,
    @Body() body: UploadMediaDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    validateUploadFile(file, MEDIA_MIME_TYPES);
    const item = await this.service.uploadMediaItem(req.user, body, file);
    return this.storage.withMediaItemUrl(item);
  }

  @Patch("media/:id")
  async updateMediaCaption(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: UpdateMediaCaptionDto,
  ) {
    const item = await this.service.updateMediaCaption(req.user, id, body);
    return this.storage.withMediaItemUrl(item);
  }

  @Delete("media/:id")
  deleteMediaItem(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.service.deleteMediaItem(req.user, id);
  }
}
