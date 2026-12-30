import { Transform, Type } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";

export const PROGRAM_SORTS = [
  "popular",
  "newest",
  "price_low",
  "price_high",
] as const;
export type ProgramSort = (typeof PROGRAM_SORTS)[number];

export class ListProgramsQueryDto {
  /** Whose community decides which coaches are shown (default: the signed-in athlete's own). */
  @IsOptional()
  @IsString()
  athleteProfileId?: string;

  @IsOptional()
  @IsString()
  sportId?: string;

  /** BEGINNER | INTERMEDIATE | ADVANCED | TOURNAMENT */
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.toUpperCase() : value,
  )
  @IsIn(["BEGINNER", "INTERMEDIATE", "ADVANCED", "TOURNAMENT"])
  tier?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "TOURNAMENT";

  @IsOptional()
  @IsString()
  cityId?: string;

  /** Matches the program name, the coach's name or the sport. */
  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsIn(PROGRAM_SORTS)
  sort?: ProgramSort;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class HomeQueryDto {
  /** Whose community decides which coaches are shown (default: the signed-in athlete's own). */
  @IsOptional()
  @IsString()
  athleteProfileId?: string;

  /** Comma-separated sport ids from the "What do you play?" picker. */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  sportIds?: string;

  @IsOptional()
  @IsString()
  cityId?: string;
}
