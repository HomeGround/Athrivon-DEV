import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";

export const MEDIA_CAPTION_MAX_LENGTH = 100;

export class ProfileHeaderDto {
  @IsOptional()
  @IsString()
  headline?: string | null;
}

/** The coach's catalog city — edited from Contact info (it gates which neighborhoods the serviceable-areas picker offers), not the header dialog. */
export class UpdateCityDto {
  @IsOptional()
  @IsString()
  cityId?: string | null;
}

export class UpdateBioDto {
  @IsString()
  bio!: string;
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

/** A coach can serve at most 2 neighborhoods — keeps the hero section's badge list short and the directory's filter meaningfully specific. */
export const MAX_SERVICEABLE_AREAS = 2;

export class UpdateServiceableAreasDto {
  @IsArray()
  @ArrayMaxSize(MAX_SERVICEABLE_AREAS)
  @IsString({ each: true })
  neighborhoodIds!: string[];
}

export class UpdateSkillsDto {
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  skills!: string[];
}

export class ExperienceDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  organization!: string;

  @IsOptional()
  @IsString()
  location?: string | null;

  @IsString()
  @IsNotEmpty()
  startDate!: string;

  @IsOptional()
  @IsString()
  endDate?: string | null;

  @IsOptional()
  @IsString()
  description?: string | null;
}

export class CertificationDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsOptional()
  @IsString()
  issuer?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  issueYear?: number | null;

  @IsOptional()
  @IsString()
  credentialUrl?: string | null;
}

export class AchievementDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number | null;

  @IsOptional()
  @IsString()
  description?: string | null;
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

export class CoachSportDto {
  @IsString()
  @IsNotEmpty()
  sportId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  experienceYears!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  pricePerSession!: number;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}
