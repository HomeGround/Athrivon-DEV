import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
  Req,
} from "@nestjs/common";
import { SupabaseAuth } from "../auth/decorators/supabase-auth.decorator";
import type { AuthenticatedRequest } from "../auth/guards/supabase-auth.guard";
import { CoachProfileService } from "./coach-profile.service";
import {
  AchievementDto,
  CertificationDto,
  CoachSportDto,
  ExperienceDto,
  MediaItemDto,
  ProfileHeaderDto,
  UpdateAddressesDto,
  UpdateBioDto,
  UpdateSkillsDto,
} from "./dto/coach-profile.dto";

@Controller("coach-profile")
@SupabaseAuth()
export class CoachProfileController {
  constructor(private readonly service: CoachProfileService) {}

  @Patch("header")
  updateHeader(
    @Req() req: AuthenticatedRequest,
    @Body() body: ProfileHeaderDto,
  ) {
    return this.service.updateHeader(req.user, body);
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
  updateBio(@Req() req: AuthenticatedRequest, @Body() body: UpdateBioDto) {
    return this.service.updateBio(req.user, body.bio);
  }

  @Patch("addresses")
  updateAddresses(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateAddressesDto,
  ) {
    return this.service.updateAddresses(req.user, body);
  }

  @Patch("skills")
  updateSkills(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateSkillsDto,
  ) {
    return this.service.updateSkills(req.user, body.skills);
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

  @Post("media")
  addMediaItem(@Req() req: AuthenticatedRequest, @Body() body: MediaItemDto) {
    return this.service.addMediaItem(req.user, body);
  }

  @Delete("media/:id")
  deleteMediaItem(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.service.deleteMediaItem(req.user, id);
  }
}
