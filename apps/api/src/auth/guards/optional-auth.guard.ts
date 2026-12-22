import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { requestContext } from "../../common/request-context";
import type { UserWithProfiles } from "../../users/users.service";
import { AuthService } from "../auth.service";

export type MaybeAuthenticatedRequest = Request & { user?: UserWithProfiles };

/**
 * For public pages that show a little more to a signed-in person (e.g. the
 * saved bookmark). No token, or a bad one, simply means "not signed in".
 */
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<MaybeAuthenticatedRequest>();
    const [type, token] = (request.headers.authorization ?? "").split(" ");
    if (type !== "Bearer" || !token) return true;
    try {
      const { user } = await this.authService.authenticate(token);
      request.user = user;
      const ctx = requestContext.getStore();
      if (ctx) {
        ctx.actorUserId = user.id;
        ctx.actorEmail = user.email;
        ctx.actorRole = user.role;
      }
    } catch {
      // Treated as anonymous.
    }
    return true;
  }
}
