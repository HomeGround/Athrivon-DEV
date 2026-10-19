import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AthleteProfileModule } from "./athlete-profile/athlete-profile.module";
import { AuthModule } from "./auth/auth.module";
import { CatalogModule } from "./catalog/catalog.module";
import { CoachProfileModule } from "./coach-profile/coach-profile.module";
import { CoachesModule } from "./coaches/coaches.module";
import { EnquiryModule } from "./enquiry/enquiry.module";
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
    AthleteProfileModule,
    CoachProfileModule,
    CoachesModule,
    VenueProfileModule,
    EnquiryModule,
  ],
})
export class AppModule {}
