import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_ROUTE_PREFIX, isAdminHost, isAdminRoutePath } from "@/lib/admin/host";

/**
 * Same app, two sites, chosen by hostname:
 *
 * - Admin host (`ADMIN_HOST`, default admin.athrivon.com, or any `admin.*`
 *   host): every request is rewritten `/x` -> `/admin-site/x`, so only the
 *   admin pages (app/admin-site) can be served — none of the public pages.
 * - Every other host: the public site, unchanged. The internal
 *   `/admin-site/*` routes 404 there so the admin UI can't be reached.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isAdminHost(request.headers.get("host"))) {
    return adminHostResponse(request);
  }

  if (isAdminRoutePath(pathname)) {
    // Rewrite to a route that doesn't exist so Next renders its 404 page.
    return NextResponse.rewrite(new URL("/__not-found", request.url));
  }

  return publicHostResponse(request);
}

function adminHostResponse(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Static files (public/ assets, icons, …) aren't pages — serve as-is.
  if (/\.[a-z0-9]+$/i.test(pathname)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? ADMIN_ROUTE_PREFIX : `${ADMIN_ROUTE_PREFIX}${pathname}`;

  const response = NextResponse.rewrite(url);
  // The admin site must never be indexed or framed, and invite links carry a
  // token in the query string, so don't leak it through the Referer header.
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("Cache-Control", "no-store");
  return response;
}

async function publicHostResponse(request: NextRequest) {
  // Paths the proxy matcher used to exclude outright (`public*`, and `auth*`
  // except /auth/callback). The matcher is now broader so the admin host can
  // be handled for every path; keep the public site's behaviour identical.
  const { pathname } = request.nextUrl;
  if (/^\/(public|auth)/.test(pathname) && !pathname.startsWith("/auth/callback")) {
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refreshes the session cookie if it's expired — required so Server
  // Components downstream see a valid session.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && pathname.startsWith("/dashboard")) {
    const redirectUrl = new URL("/sign-up", request.url);
    redirectUrl.searchParams.set("mode", "login");
    return NextResponse.redirect(redirectUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
