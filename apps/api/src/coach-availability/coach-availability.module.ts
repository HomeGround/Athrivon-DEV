import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CoachAvailabilityController } from "./coach-availability.controller";
import { CoachAvailabilityService } from "./coach-availability.service";

@Module({
  imports: [AuthModule],
  controllers: [CoachAvailabilityController],
  providers: [CoachAvailabilityService],
})
export class CoachAvailabilityModule {}
