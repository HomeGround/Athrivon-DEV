import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from "class-validator";

export const MEDIA_CAPTION_MAX_LENGTH = 100;

const AMENITY_CONDITIONS = [
  "GOOD",
  "FAIR",
  "POOR",
  "UNDER_MAINTENANCE",
] as const;
const WEEKDAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
] as const;
const ISSUE_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED"] as const;
// 24-hour "HH:mm", e.g. "06:00" or "22:30".
const TIME_OF_DAY_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export class ProfileHeaderDto {
  @IsOptional()
  @IsString()
  cityId?: string | null;
}

/** Send one: a community from the catalog, or the typed name if it isn't listed. */
export class UpdateCommunityDto {
  @IsOptional()
  @IsString()
  communityId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  communityName?: string;
}

export class LinkVenueCommunityDto {
  /** An existing community… */
  @IsOptional()
  @IsString()
  communityId?: string;

  /** …or a new one to add to the catalog, under this neighborhood. */
  @IsOptional()
  @IsString()
  neighborhoodId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;
}

export class UpdateDescriptionDto {
  @IsString()
  description!: string;
}

export class UpdateAddressDto {
  @IsOptional()
  @IsString()
  addressStreet?: string | null;

  @IsOptional()
  @IsString()
  addressLocality?: string | null;

  @IsOptional()
  @IsString()
  addressCity?: string | null;

  @IsOptional()
  @IsString()
  addressState?: string | null;

  @IsOptional()
  @IsString()
  addressCountry?: string | null;

  @IsOptional()
  @IsString()
  addressZipcode?: string | null;
}

export class UpdateAmenitiesDto {
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  amenities!: string[];
}

export class VenueSportDto {
  @IsString()
  @IsNotEmpty()
  sportId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  rentPerHour!: number;
}

export class VenueSportFacilityDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  label!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  locationLabel?: string | null;

  @IsOptional()
  @IsIn(AMENITY_CONDITIONS)
  condition?: (typeof AMENITY_CONDITIONS)[number];
}

export class FacilityAvailabilityEntryDto {
  @IsIn(WEEKDAYS)
  weekday!: (typeof WEEKDAYS)[number];

  @IsOptional()
  @Matches(TIME_OF_DAY_PATTERN, { message: "openTime must be in HH:mm format" })
  openTime?: string | null;

  @IsOptional()
  @Matches(TIME_OF_DAY_PATTERN, {
    message: "closeTime must be in HH:mm format",
  })
  closeTime?: string | null;

  @IsOptional()
  isClosed?: boolean;
}

export class SetFacilityAvailabilityDto {
  @IsArray()
  @ArrayMaxSize(7)
  @ValidateNested({ each: true })
  @Type(() => FacilityAvailabilityEntryDto)
  days!: FacilityAvailabilityEntryDto[];
}

export class AddFacilityIssueDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  description!: string;
}

export class UpdateFacilityIssueStatusDto {
  @IsIn(ISSUE_STATUSES)
  status!: (typeof ISSUE_STATUSES)[number];
}

export class UploadMediaDto {
  @IsIn(["IMAGE", "VIDEO"])
  type!: "IMAGE" | "VIDEO";

  @IsOptional()
  @IsString()
  @MaxLength(MEDIA_CAPTION_MAX_LENGTH)
  caption?: string | null;
}

export class UpdateMediaCaptionDto {
  @IsOptional()
  @IsString()
  @MaxLength(MEDIA_CAPTION_MAX_LENGTH)
  caption?: string | null;
}
