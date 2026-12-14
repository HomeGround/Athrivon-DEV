import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Keeps the platform logs healthy: makes sure next year's monthly partitions
 * exist (at startup, then daily) and warns if any table is missing the audit
 * trigger — a migration that adds a table must end with
 * `SELECT audit_attach_all();`.
 */
@Injectable()
export class LogMaintenanceService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LogMaintenanceService.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.run();
    this.timer = setInterval(() => void this.run(), DAY_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async run() {
    try {
      const created = await this.prisma.$queryRaw<
        { n: number }[]
      >`select ensure_log_partitions(12) as n`;
      if (created[0]?.n) {
        this.logger.log(`Created ${created[0].n} log partition(s)`);
      }

      const missing = await this.prisma.$queryRaw<{ relname: string }[]>`
        select c.relname
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' and not c.relispartition
          and c.relname not in ('request_log', 'audit_row_changes', 'auth_events', '_prisma_migrations')
          and not exists (
            select 1 from pg_trigger g
            where g.tgrelid = c.oid and g.tgname = 'audit_row_change_trg'
          )`;
      if (missing.length > 0) {
        this.logger.warn(
          `Tables without the audit trigger (their changes are NOT logged): ${missing
            .map((row) => row.relname)
            .join(", ")} — run SELECT audit_attach_all();`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Log maintenance failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
