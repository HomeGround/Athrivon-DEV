import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CatalogModule } from "../catalog/catalog.module";
import { StorageModule } from "../storage/storage.module";
import { AthleteProfileController } from "./athlete-profile.controller";
import { AthleteProfileService } from "./athlete-profile.service";

@Module({
  imports: [AuthModule, CatalogModule, StorageModule],
  controllers: [AthleteProfileController],
  providers: [AthleteProfileService],
})
export class AthleteProfileModule {}
