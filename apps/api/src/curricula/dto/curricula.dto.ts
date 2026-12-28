import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  Max,
  ValidateNested,
} from "class-validator";

export const LEVEL_TIERS = [
  "BEGINNER",
  "INTERMEDIATE",
  "ADVANCED",
  "TOURNAMENT",
] as const;
export type LevelTierValue = (typeof LEVEL_TIERS)[number];

const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class CreateCurriculumDto {
  @IsString()
  @IsNotEmpty()
  sportId!: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  description?: string;
}

export class UpdateCurriculumDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  description?: string | null;
}

export class SkillInputDto {
  /** Present = an existing skill (keeps its history); absent = a new skill. */
  @IsOptional()
  @IsString()
  id?: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  /** The benchmark exactly as written, e.g. "3–5 m". Optional. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(200)
  targetText?: string | null;

  /**
   * The skill's sub-skills, one per line, e.g. "Back float\nRoll recovery".
   * Optional. On PUT /skills, leaving it out keeps what's saved; null clears.
   */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  description?: string | null;
}

export class CreateLevelDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @IsIn(LEVEL_TIERS)
  tier!: LevelTierValue;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(14)
  sessionsPerWeekMin?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(14)
  sessionsPerWeekMax?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(600)
  sessionMinutesMin?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(600)
  sessionMinutesMax?: number;

  /** Length of one cycle of this level, in weeks. */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(520)
  durationWeeks?: number;

  /** Price for the level in paise. */
  @IsOptional()
  @IsInt()
  @Min(0)
  priceMinor?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => SkillInputDto)
  skills?: SkillInputDto[];
}

/** Every field optional; null clears an optional value, undefined leaves it alone. */
export class UpdateLevelDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsIn(LEVEL_TIERS)
  tier?: LevelTierValue;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(14)
  sessionsPerWeekMin?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(14)
  sessionsPerWeekMax?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(600)
  sessionMinutesMin?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(600)
  sessionMinutesMax?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(520)
  durationWeeks?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  priceMinor?: number | null;
}

export class ReorderLevelsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsString({ each: true })
  levelIds!: string[];
}

export class ReplaceSkillsDto {
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => SkillInputDto)
  skills!: SkillInputDto[];
}

export class ReleaseLevelsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsString({ each: true })
  levelIds!: string[];
}

export class AssignCoachDto {
  @IsString()
  @IsNotEmpty()
  coachProfileId!: string;
}

export class CoachSearchQueryDto {
  @IsOptional()
  @IsString()
  sportId?: string;

  /** Matches the coach's name or email. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
