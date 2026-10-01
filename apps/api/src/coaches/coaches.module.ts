import { Module } from "@nestjs/common";
import { StorageModule } from "../storage/storage.module";
import { CoachesController } from "./coaches.controller";
import { CoachesService } from "./coaches.service";

@Module({
  imports: [StorageModule],
  controllers: [CoachesController],
  providers: [CoachesService],
})
export class CoachesModule {}
