import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsISO8601,
  ValidateNested,
} from "class-validator";

export class AvailabilityWindowDto {
  /** ISO time with offset, e.g. 2026-12-28T06:00:00+05:30. */
  @IsISO8601({ strict: true })
  startAt!: string;

  @IsISO8601({ strict: true })
  endAt!: string;
}

export class PutAvailabilityDto {
  /** Every open window for the week. An empty list publishes the week with nothing free. */
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => AvailabilityWindowDto)
  windows!: AvailabilityWindowDto[];
}
