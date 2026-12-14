import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { requestContext } from "../common/request-context";
import { PrismaService } from "../prisma/prisma.service";

export interface AuthEventInput {
  event: string;
  success?: boolean;
  userId?: string | null;
  email?: string | null;
  details?: Prisma.InputJsonValue;
  /** Dedupe key for events copied from elsewhere (e.g. a session id). */
  sourceRef?: string;
}

/** Security events: admin access, invites, 2FA state, sign-ins (as first seen by the API). */
@Injectable()
export class AuthEventService {
  private readonly logger = new Logger(AuthEventService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Never throws — see RequestLogService.write. */
  async record(input: AuthEventInput): Promise<void> {
    const ctx = requestContext.getStore();
    try {
      await requestContext.exit(() =>
        this.prisma.authEvent.create({
          data: {
            event: input.event,
            success: input.success ?? true,
            userId: input.userId ?? ctx?.actorUserId ?? null,
            email: input.email ?? ctx?.actorEmail ?? null,
            ip: ctx?.ip,
            userAgent: ctx?.userAgent,
            source: "api",
            sourceRef: input.sourceRef,
            details: input.details,
          },
        }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to record auth event ${input.event}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
