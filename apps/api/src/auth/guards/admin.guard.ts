import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { AuthEventService } from "../../logging/auth-event.service";
import { adminMfaRequired } from "../admin-mfa";
import type { AuthenticatedRequest } from "./supabase-auth.guard";

/** Must run after SupabaseAuthGuard: only ADMIN accounts get through. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly events: AuthEventService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (request.user.role !== "ADMIN") {
      await this.events.record({
        event: "admin.access.denied",
        success: false,
        details: { reason: "not_an_admin", role: request.user.role },
      });
      throw new ForbiddenException("Admin access required");
    }
    return true;
  }
}

/**
 * Must run after AdminGuard: admin routes need a token issued after the
 * authenticator-app code was entered (aal2). The error code tells the app
 * which screen to show.
 */
@Injectable()
export class AdminMfaGuard implements CanActivate {
  constructor(private readonly events: AuthEventService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Temporary staging switch (ADMIN_REQUIRE_MFA=false). See admin-mfa.ts.
    if (!adminMfaRequired()) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (request.auth.aal !== "aal2") {
      const enrolled = request.auth.hasVerifiedMfaFactor;
      await this.events.record({
        event: "admin.access.denied",
        success: false,
        details: {
          reason: enrolled ? "mfa_not_verified" : "mfa_not_enrolled",
        },
      });
      throw new ForbiddenException({
        statusCode: 403,
        code: enrolled
          ? "MFA_VERIFICATION_REQUIRED"
          : "MFA_ENROLLMENT_REQUIRED",
        message: enrolled
          ? "Enter your authenticator app code to continue"
          : "Set up an authenticator app to continue",
      });
    }
    return true;
  }
}
