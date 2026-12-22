import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from "class-validator";

const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class CreatePurchaseDto {
  /** The program's id from GET /programs (the coach's published level). */
  @IsString()
  @IsNotEmpty()
  coachProgramId!: string;

  /** Who is training: the signed-in person's own profile or a child's. */
  @IsString()
  @IsNotEmpty()
  athleteProfileId!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(40)
  promoCode?: string;
}

/** What the checkout SDK hands back after a successful payment. */
export class ConfirmPaymentDto {
  @IsString()
  @IsNotEmpty()
  orderId!: string;

  @IsString()
  @IsNotEmpty()
  paymentId!: string;

  @IsString()
  @IsNotEmpty()
  signature!: string;
}

export class CancelSessionDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class SlotInputDto {
  @IsISO8601({ strict: true })
  startAt!: string;
}

export class BookSessionsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(60)
  @ValidateNested({ each: true })
  @Type(() => SlotInputDto)
  slots!: SlotInputDto[];
}

export class RescheduleSessionDto {
  @IsISO8601({ strict: true })
  startAt!: string;
}

export class SlotsQueryDto {
  /** YYYY-MM-DD (India date). */
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from!: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  to!: string;
}

export class ScheduleQueryDto {
  @IsOptional()
  @IsString()
  athleteProfileId?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  to?: string;
}

export class TrainingQueryDto {
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;

  @IsOptional()
  @IsString()
  athleteProfileId?: string;
}

export class MyProgramsQueryDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.toUpperCase() : value,
  )
  @IsIn(["PENDING_PAYMENT", "ACTIVE", "COMPLETED", "CANCELLED"])
  status?: "PENDING_PAYMENT" | "ACTIVE" | "COMPLETED" | "CANCELLED";
}
