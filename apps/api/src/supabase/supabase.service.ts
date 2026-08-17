import { Injectable, UnauthorizedException } from "@nestjs/common";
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
}
