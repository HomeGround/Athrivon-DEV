import { Module } from "@nestjs/common";
import { CitiesController } from "./cities.controller";
import { CatalogService } from "./catalog.service";
import { NeighborhoodsController } from "./neighborhoods.controller";
import { SportsController } from "./sports.controller";
import { VenuesController } from "./venues.controller";

@Module({
  controllers: [
    SportsController,
    CitiesController,
    NeighborhoodsController,
    VenuesController,
  ],
  providers: [CatalogService],
  exports: [CatalogService],
})
export class CatalogModule {}
