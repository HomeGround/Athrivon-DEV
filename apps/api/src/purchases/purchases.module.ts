import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { EmailModule } from "../email/email.module";
import { ProgramsModule } from "../programs/programs.module";
import { StorageModule } from "../storage/storage.module";
import { AdminPromoController } from "./admin-promo.controller";
import { PaymentProviderFactory } from "./payment-provider";
import { PaymentsController } from "./payments.controller";
import { MyService } from "./my.service";
import { PromoService } from "./promo.service";
import {
  MyController,
  PurchasesController,
  SessionsController,
} from "./purchases.controller";
import { PurchasesMaintenanceService } from "./purchases-maintenance.service";
import { PurchasesService } from "./purchases.service";
import { SessionsService } from "./sessions.service";

@Module({
  imports: [AuthModule, EmailModule, ProgramsModule, StorageModule],
  controllers: [
    PurchasesController,
    SessionsController,
    MyController,
    PaymentsController,
    AdminPromoController,
  ],
  providers: [
    PaymentProviderFactory,
    PromoService,
    PurchasesService,
    SessionsService,
    MyService,
    PurchasesMaintenanceService,
  ],
})
export class PurchasesModule {}
