import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { EmailModule } from "../email/email.module";
import { StorageModule } from "../storage/storage.module";
import {
  AdminChangeRequestsController,
  AdminCoachesController,
  AdminCurriculaController,
  AdminLevelsController,
  AdminUploadsController,
} from "./admin-curricula.controller";
import { ChangeRequestsService } from "./change-requests.service";
import { CoachLevelsController } from "./coach-levels.controller";
import { CoachLevelsService } from "./coach-levels.service";
import { CurriculaService } from "./curricula.service";

@Module({
  imports: [AuthModule, EmailModule, StorageModule],
  controllers: [
    AdminCurriculaController,
    AdminLevelsController,
    AdminCoachesController,
    AdminChangeRequestsController,
    AdminUploadsController,
    CoachLevelsController,
  ],
  providers: [CurriculaService, ChangeRequestsService, CoachLevelsService],
})
export class CurriculaModule {}
