import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "./auth/auth.module";
import { CatalogModule } from "./catalog/catalog.module";
import { CoachProfileModule } from "./coach-profile/coach-profile.module";
import { PrismaModule } from "./prisma/prisma.module";
import { SupabaseModule } from "./supabase/supabase.module";
import { VenueProfileModule } from "./venue-profile/venue-profile.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    SupabaseModule,
    AuthModule,
    CatalogModule,
    CoachProfileModule,
    VenueProfileModule,
  ],
})
export class AppModule {}
