import { Injectable, UnauthorizedException } from "@nestjs/common";
import { SupabaseService } from "../supabase/supabase.service";
import { UsersService, type UserWithProfiles } from "../users/users.service";

export type AssuranceLevel = "aal1" | "aal2";

export interface AuthResult {
  user: UserWithProfiles;
  /** aal2 once the account's authenticator-app code was entered for this session. */
  aal: AssuranceLevel;
  /** The account has a verified authenticator-app factor. */
  hasVerifiedMfaFactor: boolean;
  /** Supabase session id — one per sign-in. */
  sessionId?: string;
}

/**
 * Reads claims from an access token that Supabase has ALREADY verified (via
 * getUser) — so the payload can be trusted without re-checking the signature.
 */
function readTokenClaims(token: string): {
  aal?: string;
  session_id?: string;
} {
  try {
    const payload = token.split(".")[1];
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return {};
  }
}

@Injectable()
export class AuthService {
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly usersService: UsersService,
  ) {}

  /** Verifies a Supabase access token and resolves (or JIT-provisions) the backend user it belongs to. */
  async authenticateToken(token: string): Promise<UserWithProfiles> {
    return (await this.authenticate(token)).user;
  }

  /** Like authenticateToken, plus the token's 2FA assurance level. */
  async authenticate(token: string): Promise<AuthResult> {
    const supabaseUser = await this.supabaseService.validateToken(token);
    const user = await this.usersService.getOrCreateUser(supabaseUser);

    if (user.deactivatedAt) {
      throw new UnauthorizedException("This account has been deactivated");
    }

    const claims = readTokenClaims(token);
    return {
      user,
      aal: claims.aal === "aal2" ? "aal2" : "aal1",
      hasVerifiedMfaFactor: (supabaseUser.factors ?? []).some(
        (factor) => factor.status === "verified",
      ),
      sessionId: claims.session_id,
    };
  }
}
