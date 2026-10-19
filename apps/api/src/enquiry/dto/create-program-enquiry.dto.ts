import { IsEmail, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateProgramEnquiryDto {
  @IsNotEmpty()
  @IsString()
  fullName!: string;

  @IsNotEmpty()
  @IsString()
  mobile!: string;

  @IsNotEmpty()
  @IsEmail()
  email!: string;

  @IsNotEmpty()
  @IsString()
  sport!: string;

  @IsNotEmpty()
  @IsString()
  skillLevel!: string;

  @IsNotEmpty()
  @IsString()
  preferredLocation!: string;

  @IsOptional()
  @IsString()
  message?: string | null;
}
