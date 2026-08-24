import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CatalogModule } from "../catalog/catalog.module";
import { StorageModule } from "../storage/storage.module";
import { CoachProfileController } from "./coach-profile.controller";
import { CoachProfileService } from "./coach-profile.service";

@Module({
  imports: [AuthModule, CatalogModule, StorageModule],
  controllers: [CoachProfileController],
  providers: [CoachProfileService],
})
export class CoachProfileModule {}
