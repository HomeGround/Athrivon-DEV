import { Module } from "@nestjs/common";
import { UsersController } from "../users/users.controller";
import { UsersService } from "../users/users.service";
import { AuthService } from "./auth.service";
import { SupabaseAuthGuard } from "./guards/supabase-auth.guard";

// Users and Auth are folded into one module: UsersService exists only to
// support JIT-provisioning (used by AuthService) and the `/users/me`
// endpoint (used by UsersController, which itself depends on the guard
// below) — splitting them into separate modules would just create a
// circular import between the two.
@Module({
  controllers: [UsersController],
  providers: [AuthService, UsersService, SupabaseAuthGuard],
  exports: [AuthService, UsersService, SupabaseAuthGuard],
})
export class AuthModule {}
