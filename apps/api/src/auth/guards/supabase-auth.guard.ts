import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "../auth.service";
import type { UserWithCoachProfile } from "../../users/users.service";

export type AuthenticatedRequest = Request & { user: UserWithCoachProfile };

function extractBearerToken(request: Request): string | null {
  const header = request.headers.authorization;
  if (!header) return null;

  const [type, token] = header.split(" ");
  return type === "Bearer" && token ? token : null;
}

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const token = extractBearerToken(request);
    if (!token) {
      throw new UnauthorizedException("Authentication token is missing");
    }

    try {
      request.user = await this.authService.authenticateToken(token);
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException("Authentication failed");
    }

    return true;
  }
}
