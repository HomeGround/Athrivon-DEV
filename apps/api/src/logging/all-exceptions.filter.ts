import { ArgumentsHost, Catch, HttpException } from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";
import { requestContext } from "../common/request-context";

/** Behaves exactly like Nest's default filter, but remembers the error message for the request log. */
@Catch()
export class AllExceptionsFilter extends BaseExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = requestContext.getStore();
    if (ctx) {
      const message =
        exception instanceof HttpException
          ? JSON.stringify(exception.getResponse())
          : exception instanceof Error
            ? exception.message
            : String(exception);
      ctx.errorMessage = message.slice(0, 500);
    }
    super.catch(exception, host);
  }
}
