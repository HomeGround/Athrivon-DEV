import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { requestContext } from "../../common/request-context";
import { SignInTracker } from "../../logging/sign-in-tracker.service";
import type { UserWithProfiles } from "../../users/users.service";
import { AuthService, type AuthResult } from "../auth.service";

export type AuthenticatedRequest = Request & {
  user: UserWithProfiles;
  /** 2FA facts about the token that authenticated this request. */
  auth: Pick<AuthResult, "aal" | "hasVerifiedMfaFactor">;
};

function extractBearerToken(request: Request): string | null {
  const header = request.headers.authorization;
  if (!header) return null;

  const [type, token] = header.split(" ");
  return type === "Bearer" && token ? token : null;
}

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly signIns: SignInTracker,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const token = extractBearerToken(request);
    if (!token) {
      throw new UnauthorizedException("Authentication token is missing");
    }

    try {
      const result = await this.authService.authenticate(token);
      request.user = result.user;
      request.auth = {
        aal: result.aal,
        hasVerifiedMfaFactor: result.hasVerifiedMfaFactor,
      };

      // From here on every log line and database change is attributed to them.
      const ctx = requestContext.getStore();
      if (ctx) {
        ctx.actorUserId = result.user.id;
        ctx.actorEmail = result.user.email;
        ctx.actorRole = result.user.role;
      }
      void this.signIns.seen(result);
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException("Authentication failed");
    }

    return true;
  }
}
