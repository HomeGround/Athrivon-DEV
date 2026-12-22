import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/catalog.module";
import { StorageModule } from "../storage/storage.module";
import { UsersController } from "../users/users.controller";
import { UsersService } from "../users/users.service";
import { AuthService } from "./auth.service";
import { AdminGuard, AdminMfaGuard } from "./guards/admin.guard";
import { OptionalAuthGuard } from "./guards/optional-auth.guard";
import { SupabaseAuthGuard } from "./guards/supabase-auth.guard";

// Users and Auth are folded into one module: UsersService exists only to
// support JIT-provisioning (used by AuthService) and the `/users/me`
// endpoint (used by UsersController, which itself depends on the guard
// below) — splitting them into separate modules would just create a
// circular import between the two. CatalogModule is imported so JIT
// provisioning can validate the sport id captured at coach signup.
@Module({
  imports: [StorageModule, CatalogModule],
  controllers: [UsersController],
  providers: [
    AuthService,
    UsersService,
    SupabaseAuthGuard,
    AdminGuard,
    AdminMfaGuard,
    OptionalAuthGuard,
  ],
  exports: [
    AuthService,
    UsersService,
    SupabaseAuthGuard,
    AdminGuard,
    AdminMfaGuard,
    OptionalAuthGuard,
  ],
})
export class AuthModule {}
