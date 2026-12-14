/**
 * Host-based routing helpers for the admin site, which is served from the
 * same Next.js app as the public site (see proxy.ts). Pure functions — no
 * Node/Next imports — so they are safe in the proxy runtime.
 */

export const DEFAULT_ADMIN_HOST = "admin.athrivon.com";

/** Internal route prefix the admin pages live under (app/admin-site). */
export const ADMIN_ROUTE_PREFIX = "/admin-site";

/** Lowercases and strips the port from a Host header value. */
function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/:\d+$/, "");
}

/**
 * True when the request's Host header is the admin host: `ADMIN_HOST`
 * (default `admin.athrivon.com`), or any host starting with `admin.` — the
 * latter also covers `admin.localhost:3000` for local testing.
 */
export function isAdminHost(hostHeader: string | null): boolean {
  if (!hostHeader) return false;

  const host = normalizeHost(hostHeader);
  const configured = normalizeHost(process.env.ADMIN_HOST || DEFAULT_ADMIN_HOST);

  return host === configured || host.startsWith("admin.");
}

/** True when `pathname` is the internal admin route prefix or below it. */
export function isAdminRoutePath(pathname: string): boolean {
  return pathname === ADMIN_ROUTE_PREFIX || pathname.startsWith(`${ADMIN_ROUTE_PREFIX}/`);
}
