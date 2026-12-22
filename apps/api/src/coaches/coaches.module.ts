import { Module } from "@nestjs/common";
import { ProgramsModule } from "../programs/programs.module";
import { StorageModule } from "../storage/storage.module";
import { CoachesController } from "./coaches.controller";
import { CoachesService } from "./coaches.service";

@Module({
  imports: [StorageModule, ProgramsModule],
  controllers: [CoachesController],
  providers: [CoachesService],
})
export class CoachesModule {}
