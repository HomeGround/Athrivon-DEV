import { Injectable, Logger } from "@nestjs/common";
import { requestContext, type RequestContext } from "../common/request-context";
import { PrismaService } from "../prisma/prisma.service";

export interface RequestLogEntry {
  ctx: RequestContext;
  method: string;
  path: string;
  route?: string;
  statusCode: number;
  durationMs: number;
}

@Injectable()
export class RequestLogService {
  private readonly logger = new Logger(RequestLogService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Fire-and-forget: a logging failure must never fail the request it describes. */
  write(entry: RequestLogEntry): void {
    const { ctx } = entry;
    // exit(): log writes aren't attributed to the request that caused them.
    requestContext.exit(() => {
      this.prisma.requestLog
        .create({
          data: {
            requestId: ctx.requestId,
            actorUserId: ctx.actorUserId,
            actorEmail: ctx.actorEmail,
            actorRole: ctx.actorRole,
            ip: ctx.ip,
            userAgent: ctx.userAgent,
            client: ctx.client,
            origin: ctx.origin,
            method: entry.method,
            path: entry.path,
            route: entry.route,
            statusCode: entry.statusCode,
            durationMs: entry.durationMs,
            errorMessage: ctx.errorMessage?.slice(0, 500),
          },
        })
        .catch((error: unknown) =>
          this.logger.error(
            `Failed to write request log: ${error instanceof Error ? error.message : String(error)}`,
          ),
        );
    });
  }
}
