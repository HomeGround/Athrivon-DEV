import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
  Put,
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
  VIDEO_MIME_TYPES,
  validateUploadFile,
} from "../storage/upload-validation";
import { VenueProfileService } from "./venue-profile.service";
import {
  AddFacilityIssueDto,
  ProfileHeaderDto,
  UpdateCommunityDto,
  SetFacilityAvailabilityDto,
  UpdateAddressDto,
  UpdateAmenitiesDto,
  UpdateDescriptionDto,
  UpdateMediaCaptionDto,
  UpdateFacilityIssueStatusDto,
  UploadMediaDto,
  VenueSportFacilityDto,
  VenueSportDto,
} from "./dto/venue-profile.dto";

const MEDIA_MIME_TYPES = [...IMAGE_MIME_TYPES, ...VIDEO_MIME_TYPES];

@Controller("venue-profile")
@SupabaseAuth()
export class VenueProfileController {
  constructor(
    private readonly service: VenueProfileService,
    private readonly storage: StorageService,
  ) {}

  @Patch("header")
  async updateHeader(
    @Req() req: AuthenticatedRequest,
    @Body() body: ProfileHeaderDto,
  ) {
    const profile = await this.service.updateHeader(req.user, body);
    return this.storage.withVenueProfileUrls(profile);
  }

  @Patch("community")
  async updateCommunity(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateCommunityDto,
  ) {
    const profile = await this.service.updateCommunity(req.user, body);
    return this.storage.withVenueProfileUrls(profile);
  }

  @Post("header/logo")
  @UseInterceptors(
    FileInterceptor("file", { limits: UPLOAD_INTERCEPTOR_LIMITS }),
  )
  async uploadLogo(
    @Req() req: AuthenticatedRequest,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    validateUploadFile(file, IMAGE_MIME_TYPES);
    const profile = await this.service.uploadLogo(req.user, file);
    return this.storage.withVenueProfileUrls(profile);
  }

  @Delete("header/logo")
  async removeLogo(@Req() req: AuthenticatedRequest) {
    const profile = await this.service.removeLogo(req.user);
    return this.storage.withVenueProfileUrls(profile);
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
    return this.storage.withVenueProfileUrls(profile);
  }

  @Delete("header/cover")
  async removeCoverImage(@Req() req: AuthenticatedRequest) {
    const profile = await this.service.removeCoverImage(req.user);
    return this.storage.withVenueProfileUrls(profile);
  }

  @Patch("description")
  async updateDescription(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateDescriptionDto,
  ) {
    const profile = await this.service.updateDescription(
      req.user,
      body.description,
    );
    return this.storage.withVenueProfileUrls(profile);
  }

  @Patch("address")
  async updateAddress(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateAddressDto,
  ) {
    const profile = await this.service.updateAddress(req.user, body);
    return this.storage.withVenueProfileUrls(profile);
  }

  @Patch("amenities")
  async updateAmenities(
    @Req() req: AuthenticatedRequest,
    @Body() body: UpdateAmenitiesDto,
  ) {
    const profile = await this.service.updateAmenities(
      req.user,
      body.amenities,
    );
    return this.storage.withVenueProfileUrls(profile);
  }

  @Post("sports")
  addSport(@Req() req: AuthenticatedRequest, @Body() body: VenueSportDto) {
    return this.service.addSport(req.user, body);
  }

  @Patch("sports/:id")
  updateSport(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() body: VenueSportDto,
  ) {
    return this.service.updateSport(req.user, id, body);
  }

  @Delete("sports/:id")
  deleteSport(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.service.deleteSport(req.user, id);
  }

  @Post("sports/:id/facilities")
  addFacility(
    @Req() req: AuthenticatedRequest,
    @Param("id") sportId: string,
    @Body() body: VenueSportFacilityDto,
  ) {
    return this.service.addFacility(req.user, sportId, body);
  }

  @Patch("sports/:id/facilities/:facilityId")
  updateFacility(
    @Req() req: AuthenticatedRequest,
    @Param("id") sportId: string,
    @Param("facilityId") facilityId: string,
    @Body() body: VenueSportFacilityDto,
  ) {
    return this.service.updateFacility(req.user, sportId, facilityId, body);
  }

  @Delete("sports/:id/facilities/:facilityId")
  deleteFacility(
    @Req() req: AuthenticatedRequest,
    @Param("id") sportId: string,
    @Param("facilityId") facilityId: string,
  ) {
    return this.service.deleteFacility(req.user, sportId, facilityId);
  }

  @Put("sports/:id/facilities/:facilityId/availability")
  setFacilityAvailability(
    @Req() req: AuthenticatedRequest,
    @Param("id") sportId: string,
    @Param("facilityId") facilityId: string,
    @Body() body: SetFacilityAvailabilityDto,
  ) {
    return this.service.setFacilityAvailability(
      req.user,
      sportId,
      facilityId,
      body,
    );
  }

  @Post("sports/:id/facilities/:facilityId/issues")
  addFacilityIssue(
    @Req() req: AuthenticatedRequest,
    @Param("id") sportId: string,
    @Param("facilityId") facilityId: string,
    @Body() body: AddFacilityIssueDto,
  ) {
    return this.service.addFacilityIssue(req.user, sportId, facilityId, body);
  }

  @Patch("sports/:id/facilities/:facilityId/issues/:issueId")
  updateFacilityIssueStatus(
    @Req() req: AuthenticatedRequest,
    @Param("id") sportId: string,
    @Param("facilityId") facilityId: string,
    @Param("issueId") issueId: string,
    @Body() body: UpdateFacilityIssueStatusDto,
  ) {
    return this.service.updateFacilityIssueStatus(
      req.user,
      sportId,
      facilityId,
      issueId,
      body,
    );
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
