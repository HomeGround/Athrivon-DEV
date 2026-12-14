import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Per-request facts, available anywhere in the call chain without passing
 * them around. The logging middleware creates it; the auth guard fills in the
 * actor once the token is verified. PrismaService stamps request id + actor
 * onto every write transaction so the database audit trigger knows who made
 * each change.
 */
export interface RequestContext {
  requestId: string;
  actorUserId?: string;
  actorEmail?: string;
  actorRole?: string;
  ip?: string;
  userAgent?: string;
  /** Self-reported by the app in the X-Client header (web, admin-web, mobile…). */
  client?: string;
  origin?: string;
  /** Message of the exception that ended the request, if any. */
  errorMessage?: string;
  /** True while running inside PrismaService.runInTransaction (already stamped). */
  inTx?: boolean;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();
