import { Injectable } from "@nestjs/common";
import { SupabaseService } from "../supabase/supabase.service";
import {
  UsersService,
  type UserWithCoachProfile,
} from "../users/users.service";

@Injectable()
export class AuthService {
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly usersService: UsersService,
  ) {}

  /** Verifies a Supabase access token and resolves (or JIT-provisions) the backend user it belongs to. */
  async authenticateToken(token: string): Promise<UserWithCoachProfile> {
    const supabaseUser = await this.supabaseService.validateToken(token);
    return this.usersService.getOrCreateUser(supabaseUser);
  }
}
