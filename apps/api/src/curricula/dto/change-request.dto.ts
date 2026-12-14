import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";

const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export const CHANGE_ITEM_KINDS = [
  "SKILL_TARGET",
  "SESSION_MINUTES",
  "SESSIONS_PER_WEEK",
  "PRICE",
] as const;
export type ChangeItemKindValue = (typeof CHANGE_ITEM_KINDS)[number];

export const CHANGE_REQUEST_STATUSES = [
  "WAITING",
  "RETURNED",
  "APPROVED",
] as const;

// ---- Coach side ----------------------------------------------------------

export class ChangeItemInputDto {
  @IsIn(CHANGE_ITEM_KINDS)
  kind!: ChangeItemKindValue;

  /** Required for SKILL_TARGET, not allowed otherwise. */
  @IsOptional()
  @IsString()
  skillId?: string;

  /**
   * The wanted value as text: benchmark text for SKILL_TARGET; a whole number
   * for SESSION_MINUTES and SESSIONS_PER_WEEK; paise for PRICE.
   */
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  newValue!: string;
}

export class CreateChangeRequestDto {
  /** Why the coach wants the change ("Shorter glide target for under-6s…"). */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  note?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ChangeItemInputDto)
  items!: ChangeItemInputDto[];
}

export class CoachChangeRequestQueryDto {
  @IsOptional()
  @IsIn(CHANGE_REQUEST_STATUSES)
  status?: (typeof CHANGE_REQUEST_STATUSES)[number];
}

// ---- Admin side ----------------------------------------------------------

export class AdminChangeRequestQueryDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.toUpperCase() : value,
  )
  @IsIn(CHANGE_REQUEST_STATUSES)
  status?: (typeof CHANGE_REQUEST_STATUSES)[number];
}

export class ItemDecisionDto {
  @IsString()
  @IsNotEmpty()
  itemId!: string;

  @IsIn(["ACCEPTED", "REJECTED"])
  decision!: "ACCEPTED" | "REJECTED";
}

export class DecideChangeRequestDto {
  @IsIn(["APPROVE", "SEND_BACK"])
  action!: "APPROVE" | "SEND_BACK";

  /** One entry per change. */
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ItemDecisionDto)
  items!: ItemDecisionDto[];

  /** Required when sending back; optional when approving. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  note?: string;
}
