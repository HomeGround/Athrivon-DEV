import { Global, Module } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { AllExceptionsFilter } from "./all-exceptions.filter";
import { AuthEventService } from "./auth-event.service";
import { LogMaintenanceService } from "./log-maintenance.service";
import { RequestContextMiddleware } from "./request-context.middleware";
import { RequestLogService } from "./request-log.service";
import { SignInTracker } from "./sign-in-tracker.service";

@Global()
@Module({
  providers: [
    RequestLogService,
    AuthEventService,
    LogMaintenanceService,
    SignInTracker,
    RequestContextMiddleware,
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
  exports: [
    RequestLogService,
    AuthEventService,
    SignInTracker,
    RequestContextMiddleware,
  ],
})
export class LoggingModule {}
