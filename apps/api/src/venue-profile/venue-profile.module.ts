import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CatalogModule } from "../catalog/catalog.module";
import { StorageModule } from "../storage/storage.module";
import { AdminVenuesController } from "./admin-venues.controller";
import { AdminVenuesService } from "./admin-venues.service";
import { VenueProfileController } from "./venue-profile.controller";
import { VenueProfileService } from "./venue-profile.service";

@Module({
  imports: [AuthModule, CatalogModule, StorageModule],
  controllers: [VenueProfileController, AdminVenuesController],
  providers: [VenueProfileService, AdminVenuesService],
})
export class VenueProfileModule {}
