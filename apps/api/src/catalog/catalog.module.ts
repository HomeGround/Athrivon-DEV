import { Module } from "@nestjs/common";
import { CitiesController } from "./cities.controller";
import { CatalogService } from "./catalog.service";
import { SportsController } from "./sports.controller";

@Module({
  controllers: [SportsController, CitiesController],
  providers: [CatalogService],
  exports: [CatalogService],
})
export class CatalogModule {}
