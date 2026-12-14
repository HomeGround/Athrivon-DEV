import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { requestContext, type RequestContext } from "../common/request-context";

const WRITE_OPERATIONS = new Set([
  "create",
  "createMany",
  "createManyAndReturn",
  "update",
  "updateMany",
  "updateManyAndReturn",
  "upsert",
  "delete",
  "deleteMany",
  "$executeRaw",
  "$executeRawUnsafe",
]);

/**
 * Tells the database who is writing: sets app.request_id / app.actor_user_id
 * for the current transaction, which the audit trigger on every table copies
 * into audit_row_changes. `set_config(..., true)` is transaction-local, so it
 * cannot leak into another request on the same pooled connection.
 */
function stampStatement(client: PrismaClient, ctx: Partial<RequestContext>) {
  return client.$executeRaw`select set_config('app.request_id', ${ctx.requestId ?? ""}, true), set_config('app.actor_user_id', ${ctx.actorUserId ?? ""}, true)`;
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    super();
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const base = this;

    // Every single write made during an API request runs as [stamp, write] in
    // one short transaction, so no service has to remember to attribute its
    // changes. Reads are untouched. Multi-step writes that need their own
    // transaction use runInTransaction below.
    return this.$extends({
      query: {
        $allOperations: async ({ operation, args, query }) => {
          const ctx = requestContext.getStore();
          if (!ctx || ctx.inTx || !WRITE_OPERATIONS.has(operation)) {
            return query(args);
          }
          const [, result] = await base.$transaction([
            stampStatement(base, ctx),
            query(args),
          ]);
          return result;
        },
      },
    }) as unknown as this;
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /**
   * Interactive transaction that is attributed like any other write. Use this
   * (not `$transaction`) for multi-step writes inside a request.
   */
  runInTransaction<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
    options?: { maxWait?: number; timeout?: number },
  ): Promise<T> {
    const ctx = requestContext.getStore();
    return this.$transaction(async (tx) => {
      // Everything inside — including the stamp itself — must skip the
      // single-write wrapper above (it would run the stamp on a different
      // connection), hence inTx before anything else.
      return requestContext.run(
        { ...(ctx ?? { requestId: "" }), inTx: true },
        async () => {
          await stampStatement(tx as unknown as PrismaClient, ctx ?? {});
          return fn(tx);
        },
      );
    }, options);
  }
}
