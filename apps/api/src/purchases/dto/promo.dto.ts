import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsDate,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from "class-validator";

const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class CreatePromoCodeDto {
  /** 3-32 letters, digits, "-" or "_"; stored in upper case. */
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Matches(/^[A-Z0-9_-]{3,32}$/, {
    message: "code must be 3-32 letters, digits, - or _",
  })
  code!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(200)
  description?: string;

  @IsIn(["PERCENT", "FLAT"])
  kind!: "PERCENT" | "FLAT";

  /** PERCENT: 1-100. FLAT: paise off. */
  @IsInt()
  @Min(1)
  value!: number;

  /** Cap for a PERCENT code, in paise. */
  @IsOptional()
  @IsInt()
  @Min(1)
  maxDiscountMinor?: number;

  /** The program price must be at least this (paise). */
  @IsOptional()
  @IsInt()
  @Min(0)
  minPriceMinor?: number;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  validFrom?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  validUntil?: Date;

  /** Total uses across everyone. Omit for unlimited. */
  @IsOptional()
  @IsInt()
  @Min(1)
  maxRedemptions?: number;

  /** Uses per account. Default 1. */
  @IsOptional()
  @IsInt()
  @Min(1)
  maxPerUser?: number;

  @IsOptional()
  @IsString()
  sportId?: string;

  /** A level (program) id. */
  @IsOptional()
  @IsString()
  programId?: string;
}

/** `null` clears an optional limit; omitted fields stay as they are. */
export class UpdatePromoCodeDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(200)
  description?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  validFrom?: Date | null;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  validUntil?: Date | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxRedemptions?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxPerUser?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  minPriceMinor?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxDiscountMinor?: number | null;
}

export class ApplyPromoDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  code!: string;
}
