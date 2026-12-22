import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { PurchasesService } from "./purchases.service";

const FIVE_MINUTES_MS = 5 * 60_000;

/** Cancels checkouts nobody paid for in time. */
@Injectable()
export class PurchasesMaintenanceService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PurchasesMaintenanceService.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly purchases: PurchasesService) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.run(), FIVE_MINUTES_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async run() {
    try {
      const expired = await this.purchases.expirePending();
      if (expired > 0) {
        this.logger.log(`Cancelled ${expired} unpaid checkout(s)`);
      }
    } catch (error) {
      this.logger.error(
        `Could not expire unpaid checkouts: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
