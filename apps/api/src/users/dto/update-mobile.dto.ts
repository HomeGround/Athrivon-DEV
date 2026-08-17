import { IsOptional, IsString } from "class-validator";

export class UpdateMobileDto {
  @IsOptional()
  @IsString()
  mobile?: string | null;
}
