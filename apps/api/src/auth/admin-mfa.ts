/**
 * Whether admin routes demand an authenticator-app code (aal2 token).
 *
 * ON by default. Set ADMIN_REQUIRE_MFA=false to turn it off — meant ONLY for
 * staging while 2FA is not rolled out. Production must leave it unset/true.
 * Read on every call so the guard and GET /admin/me can never disagree.
 */
export function adminMfaRequired(): boolean {
  const value = (process.env.ADMIN_REQUIRE_MFA ?? "true").trim().toLowerCase();
  return !["false", "0", "off", "no"].includes(value);
}
