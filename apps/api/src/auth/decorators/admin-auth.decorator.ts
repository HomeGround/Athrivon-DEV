import { applyDecorators, UseGuards } from "@nestjs/common";
import { AdminGuard, AdminMfaGuard } from "../guards/admin.guard";
import { SupabaseAuthGuard } from "../guards/supabase-auth.guard";

/**
 * Admin-only route: valid token + ADMIN role + authenticator-app code (aal2).
 * Every /admin route uses this except the ones that must work before 2FA is
 * set up (see AdminAuthPreMfa).
 */
export function AdminAuth() {
  return applyDecorators(
    UseGuards(SupabaseAuthGuard, AdminGuard, AdminMfaGuard),
  );
}

/**
 * Admin-only route that works with a password-only (aal1) token. Only for
 * /admin/me — the admin web app needs it to find out whether to show the
 * "set up authenticator" or "enter code" screen.
 */
export function AdminAuthPreMfa() {
  return applyDecorators(UseGuards(SupabaseAuthGuard, AdminGuard));
}
