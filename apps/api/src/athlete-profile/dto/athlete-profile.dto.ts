import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
} from "class-validator";

export class UpdateAthleteProfileDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string | null;

  @IsOptional()
  @IsString()
  gender?: string | null;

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

  @IsOptional()
  @IsString()
  communityVenueName?: string | null;

  @IsOptional()
  @IsString()
  headline?: string | null;

  @IsOptional()
  @IsString()
  cityId?: string | null;

  /** The community (locality) the athlete trains in — send null to clear. Needed before sessions can be booked. */
  @IsOptional()
  @IsString()
  communityId?: string | null;

  @IsOptional()
  @IsString()
  emergencyContact?: string | null;

  @IsOptional()
  @IsString()
  emergencyPhone?: string | null;
}

/** Same fields as an update, but fullName is required — a child profile needs at least a name to exist. */
export class CreateChildProfileDto extends UpdateAthleteProfileDto {
  @IsNotEmpty()
  @IsString()
  declare fullName: string;
}
