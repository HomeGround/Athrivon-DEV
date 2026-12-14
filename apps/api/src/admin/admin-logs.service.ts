import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type {
  AuthEventQueryDto,
  ChangeLogQueryDto,
  LogQueryDto,
  RequestLogQueryDto,
} from "./dto/log-query.dto";

const DEFAULT_LIMIT = 50;

function encodeCursor(occurredAt: Date, id: string): string {
  return Buffer.from(`${occurredAt.toISOString()}|${id}`).toString("base64url");
}

function decodeCursor(cursor: string): { occurredAt: Date; id: string } {
  try {
    const [iso, ...rest] = Buffer.from(cursor, "base64url")
      .toString("utf8")
      .split("|");
    const occurredAt = new Date(iso);
    const id = rest.join("|");
    if (Number.isNaN(occurredAt.getTime()) || !id) throw new Error();
    return { occurredAt, id };
  } catch {
    throw new BadRequestException("Invalid cursor");
  }
}

/** Time range + "older than the cursor" — shared by all three logs. */
function baseWhere(query: LogQueryDto) {
  const and: Array<{ occurredAt?: Prisma.DateTimeFilter; OR?: unknown[] }> = [];
  if (query.from || query.to) {
    and.push({ occurredAt: { gte: query.from, lte: query.to } });
  }
  if (query.cursor) {
    const { occurredAt, id } = decodeCursor(query.cursor);
    and.push({
      OR: [{ occurredAt: { lt: occurredAt } }, { occurredAt, id: { lt: id } }],
    });
  }
  return and;
}

function page<T extends { occurredAt: Date; id: string }>(
  rows: T[],
  limit: number,
) {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1];
  return {
    items,
    nextCursor: hasMore && last ? encodeCursor(last.occurredAt, last.id) : null,
  };
}

/** Read-only views over the append-only platform logs. Newest first. */
@Injectable()
export class AdminLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async requests(query: RequestLogQueryDto) {
    const limit = query.limit ?? DEFAULT_LIMIT;
    const where = {
      AND: [
        ...baseWhere(query),
        {
          actorUserId: query.actorUserId,
          requestId: query.requestId,
          method: query.method,
          statusCode: query.statusCode,
          client: query.client,
          path: query.path
            ? { contains: query.path, mode: "insensitive" as const }
            : undefined,
        },
      ],
    } as Prisma.RequestLogWhereInput;
    const rows = await this.prisma.requestLog.findMany({
      where,
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      take: limit + 1,
    });
    return page(rows, limit);
  }

  async changes(query: ChangeLogQueryDto) {
    const limit = query.limit ?? DEFAULT_LIMIT;
    const where = {
      AND: [
        ...baseWhere(query),
        {
          actorUserId: query.actorUserId,
          requestId: query.requestId,
          tableName: query.table,
          rowId: query.rowId,
          operation: query.operation,
        },
      ],
    } as Prisma.AuditRowChangeWhereInput;
    const rows = await this.prisma.auditRowChange.findMany({
      where,
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      take: limit + 1,
    });
    const { items, nextCursor } = page(rows, limit);
    // BigInt can't be serialised to JSON.
    return {
      items: items.map((row) => ({ ...row, txId: row.txId.toString() })),
      nextCursor,
    };
  }

  async authEvents(query: AuthEventQueryDto) {
    const limit = query.limit ?? DEFAULT_LIMIT;
    const where = {
      AND: [
        ...baseWhere(query),
        {
          userId: query.actorUserId,
          event: query.event,
          email: query.email
            ? { equals: query.email, mode: "insensitive" as const }
            : undefined,
        },
      ],
    } as Prisma.AuthEventWhereInput;
    const rows = await this.prisma.authEvent.findMany({
      where,
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      take: limit + 1,
    });
    return page(rows, limit);
  }

  /** One request together with every database change it made. */
  async request(requestId: string) {
    const [requests, changes] = await Promise.all([
      this.prisma.requestLog.findMany({ where: { requestId }, take: 1 }),
      this.prisma.auditRowChange.findMany({
        where: { requestId },
        orderBy: { occurredAt: "asc" },
        take: 500,
      }),
    ]);
    return {
      request: requests[0] ?? null,
      changes: changes.map((row) => ({ ...row, txId: row.txId.toString() })),
    };
  }
}
