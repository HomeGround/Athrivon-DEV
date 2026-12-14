import { randomUUID } from "node:crypto";
import { Injectable, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import { requestContext, type RequestContext } from "../common/request-context";
import { RequestLogService } from "./request-log.service";

function header(req: Request, name: string): string | undefined {
  const value = req.headers[name];
  const text = Array.isArray(value) ? value[0] : value;
  return text ? text.slice(0, 300) : undefined;
}

/**
 * First thing that runs for every request: opens the request context, and
 * once the response is sent writes one request_log row (success or failure,
 * reads included). Never stores bodies, headers or query strings.
 */
@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  constructor(private readonly requestLog: RequestLogService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const startedAt = Date.now();
    const ctx: RequestContext = {
      requestId: randomUUID(),
      ip: req.ip,
      userAgent: header(req, "user-agent"),
      client: header(req, "x-client"),
      origin: header(req, "origin"),
    };
    res.setHeader("X-Request-Id", ctx.requestId);

    res.on("finish", () => {
      // The matched route pattern only exists once routing has happened.
      const route = req.route?.path
        ? `${req.baseUrl ?? ""}${String(req.route.path)}`
        : undefined;
      this.requestLog.write({
        ctx,
        method: req.method,
        path: req.originalUrl.split("?")[0].slice(0, 500),
        route,
        statusCode: res.statusCode,
        durationMs: Date.now() - startedAt,
      });
    });

    requestContext.run(ctx, next);
  }
}
