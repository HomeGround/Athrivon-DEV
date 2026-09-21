import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CatalogModule } from "../catalog/catalog.module";
import { StorageModule } from "../storage/storage.module";
import { VenueProfileController } from "./venue-profile.controller";
import { VenueProfileService } from "./venue-profile.service";

@Module({
  imports: [AuthModule, CatalogModule, StorageModule],
  controllers: [VenueProfileController],
  providers: [VenueProfileService],
})
export class VenueProfileModule {}
