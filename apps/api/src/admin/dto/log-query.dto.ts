import { Transform, Type } from "class-transformer";
import {
  IsDate,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";

/** Shared filters and cursor paging for the three log endpoints. */
export class LogQueryDto {
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  actorUserId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  requestId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;

  /** Opaque value from the previous page's nextCursor. */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  cursor?: string;
}

export class RequestLogQueryDto extends LogQueryDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.toUpperCase() : value,
  )
  @IsIn(["GET", "POST", "PUT", "PATCH", "DELETE"])
  method?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(599)
  statusCode?: number;

  /** Substring of the request path. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  path?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  client?: string;
}

export class ChangeLogQueryDto extends LogQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  table?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  rowId?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.toUpperCase() : value,
  )
  @IsIn(["INSERT", "UPDATE", "DELETE"])
  operation?: string;
}

export class AuthEventQueryDto extends LogQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  event?: string;

  @IsOptional()
  @IsString()
  @MaxLength(254)
  email?: string;
}
