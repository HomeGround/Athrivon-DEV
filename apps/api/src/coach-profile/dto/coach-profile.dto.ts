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

  @IsOptional()
  @IsString()
  cityId?: string | null;
}

export class UpdateBioDto {
  @IsString()
  bio!: string;
}

export class UpdateAddressesDto {
  @IsOptional()
  @IsString()
  primaryAddressStreet?: string | null;

  @IsOptional()
  @IsString()
  primaryAddressLocality?: string | null;

  @IsOptional()
  @IsString()
  primaryAddressCity?: string | null;

  @IsOptional()
  @IsString()
  primaryAddressState?: string | null;

  @IsOptional()
  @IsString()
  primaryAddressCountry?: string | null;

  @IsOptional()
  @IsString()
  primaryAddressZipcode?: string | null;

  @IsOptional()
  @IsString()
  temporaryAddressStreet?: string | null;

  @IsOptional()
  @IsString()
  temporaryAddressLocality?: string | null;

  @IsOptional()
  @IsString()
  temporaryAddressCity?: string | null;

  @IsOptional()
  @IsString()
  temporaryAddressState?: string | null;

  @IsOptional()
  @IsString()
  temporaryAddressCountry?: string | null;

  @IsOptional()
  @IsString()
  temporaryAddressZipcode?: string | null;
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
