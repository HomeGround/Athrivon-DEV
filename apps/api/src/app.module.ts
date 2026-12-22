import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AdminModule } from "./admin/admin.module";
import { AthleteProfileModule } from "./athlete-profile/athlete-profile.module";
import { AuthModule } from "./auth/auth.module";
import { CoachAvailabilityModule } from "./coach-availability/coach-availability.module";
import { CurriculaModule } from "./curricula/curricula.module";
import { CatalogModule } from "./catalog/catalog.module";
import { CoachProfileModule } from "./coach-profile/coach-profile.module";
import { CoachesModule } from "./coaches/coaches.module";
import { EnquiryModule } from "./enquiry/enquiry.module";
import { LoggingModule } from "./logging/logging.module";
import { RequestContextMiddleware } from "./logging/request-context.middleware";
import { PrismaModule } from "./prisma/prisma.module";
import { ProgramsModule } from "./programs/programs.module";
import { PurchasesModule } from "./purchases/purchases.module";
import { SupabaseModule } from "./supabase/supabase.module";
import { VenueProfileModule } from "./venue-profile/venue-profile.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    LoggingModule,
    SupabaseModule,
    AuthModule,
    CatalogModule,
    AthleteProfileModule,
    CoachProfileModule,
    CoachesModule,
    VenueProfileModule,
    EnquiryModule,
    AdminModule,
    CurriculaModule,
    ProgramsModule,
    PurchasesModule,
    CoachAvailabilityModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Every request gets a context (request id, actor) and a request_log row.
    consumer.apply(RequestContextMiddleware).forRoutes("*path");
  }
}
