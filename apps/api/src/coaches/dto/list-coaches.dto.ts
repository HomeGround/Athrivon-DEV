import { IsIn, IsOptional, IsString } from "class-validator";

const SORT_VALUES = [
  "recommended",
  "rating",
  "experience",
  "price_low",
  "price_high",
] as const;
export type CoachSort = (typeof SORT_VALUES)[number];

export class ListCoachesQueryDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsString()
  sportId?: string;

  @IsOptional()
  @IsString()
  cityId?: string;

  @IsOptional()
  @IsString()
  neighborhoodId?: string;

  @IsOptional()
  @IsString()
  venueId?: string;

  @IsOptional()
  @IsIn(SORT_VALUES)
  sort?: CoachSort;
}
