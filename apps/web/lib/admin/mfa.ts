import type { AdminMfaNext } from "./types";

/** Where an admin must go next, given `mfa.next` from GET /api/admin/me. */
export function routeForMfaNext(next: AdminMfaNext): "/mfa/enroll" | "/mfa/verify" | "/" {
  if (next === "enroll") return "/mfa/enroll";
  if (next === "verify") return "/mfa/verify";
  return "/";
}
