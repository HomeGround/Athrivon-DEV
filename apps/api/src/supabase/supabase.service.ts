import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  createClient,
  type SupabaseClient,
  type User,
} from "@supabase/supabase-js";
import WebSocket from "ws";

@Injectable()
export class SupabaseService {
  private readonly client: SupabaseClient;

  constructor(configService: ConfigService) {
    const url = configService.getOrThrow<string>("SUPABASE_URL");
    const serviceRoleKey = configService.getOrThrow<string>(
      "SUPABASE_SERVICE_ROLE_KEY",
    );

    this.client = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      // supabase-js always constructs a Realtime client, which needs a
      // WebSocket implementation on Node < 22 (no native global) — this
      // service never uses Realtime, but the constructor still throws
      // without one.
      realtime: { transport: WebSocket as unknown as never },
    });
  }

  /** Verifies a Supabase-issued access token and returns the Supabase user it belongs to. */
  async validateToken(token: string): Promise<User> {
    const { data, error } = await this.client.auth.getUser(token);

    if (error || !data.user) {
      throw new UnauthorizedException("Invalid or expired token");
    }

    return data.user;
  }

  // ---- Admin account management (service-role only) --------------------

  /** Creates an already-confirmed email + password account. */
  async createAuthUser(input: {
    email: string;
    password: string;
    fullName: string;
  }): Promise<User> {
    const { data, error } = await this.client.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.fullName },
    });

    if (error || !data.user) {
      if (
        error?.status === 422 ||
        /already|registered|exists/i.test(error?.message ?? "")
      ) {
        throw new ConflictException(
          "An account with this email already exists",
        );
      }
      throw new Error(
        `Supabase could not create the account: ${error?.message}`,
      );
    }
    return data.user;
  }

  async deleteAuthUser(supabaseId: string): Promise<void> {
    const { error } = await this.client.auth.admin.deleteUser(supabaseId);
    if (error)
      throw new Error(
        `Supabase could not delete the account: ${error.message}`,
      );
  }

  /** A banned account can no longer sign in or refresh its session. */
  async setBanned(supabaseId: string, banned: boolean): Promise<void> {
    const { error } = await this.client.auth.admin.updateUserById(supabaseId, {
      ban_duration: banned ? "876000h" : "none",
    });
    if (error)
      throw new Error(
        `Supabase could not update the account: ${error.message}`,
      );
  }

  /** Finds a Supabase account by email (null when none). */
  async findAuthUserByEmail(email: string): Promise<User | null> {
    const target = email.toLowerCase();
    // listUsers has no email filter; the admin set is tiny, so page through.
    for (let page = 1; page <= 50; page++) {
      const { data, error } = await this.client.auth.admin.listUsers({
        page,
        perPage: 200,
      });
      if (error)
        throw new Error(`Supabase could not list accounts: ${error.message}`);
      const match = data.users.find(
        (user) => user.email?.toLowerCase() === target,
      );
      if (match) return match;
      if (data.users.length < 200) return null;
    }
    return null;
  }

  /** Removes every authenticator-app factor, so the person can enrol a new one. Returns how many. */
  async resetMfaFactors(supabaseId: string): Promise<number> {
    const { data, error } = await this.client.auth.admin.mfa.listFactors({
      userId: supabaseId,
    });
    if (error)
      throw new Error(`Supabase could not list factors: ${error.message}`);

    for (const factor of data.factors) {
      const { error: deleteError } =
        await this.client.auth.admin.mfa.deleteFactor({
          id: factor.id,
          userId: supabaseId,
        });
      if (deleteError) {
        throw new Error(
          `Supabase could not delete a factor: ${deleteError.message}`,
        );
      }
    }
    return data.factors.length;
  }
}
