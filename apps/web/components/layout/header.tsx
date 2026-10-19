"use client";

import {
  Building2,
  CalendarClock,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  type LucideIcon,
  Menu,
  MapPin,
  Search,
  Star,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cityOptions, sportOptions } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { useAuthUser } from "@/hooks/use-auth-user";

const filterTriggerClassName =
  "data-[size=default]:h-9 gap-1.5 rounded-2xl border-foreground/10 bg-foreground/5 px-5 text-sm font-semibold text-muted-foreground hover:border-foreground/20 hover:text-foreground";

// Sentinels for the "no filter" state of the header's sport/city selects —
// kept out of the query string so a bare "/coaches" link stays clean.
const ALL_SPORTS = "All Sports";
const ALL_CITIES = "All Cities";

// PRE-LAUNCH: hides the header's sport/city search bar everywhere, for
// everyone — the Elite Coaches directory isn't ready to promote yet. Flip
// to false to restore the original per-route/per-role behavior below. See
// PRE_LAUNCH_CHANGES.md.
const PRE_LAUNCH_HIDE_HEADER_SEARCH = true;

// PRE-LAUNCH: "My Sessions" hidden from the coach nav — the page and its
// functionality at /dashboard/sessions are untouched, just not linked from
// here yet. Flip to false to restore. See PRE_LAUNCH_CHANGES.md.
const PRE_LAUNCH_HIDE_COACH_SESSIONS_NAV = true;

const coachNavItems = [
  { label: "My Profile", href: "/dashboard/profile", icon: UserRound },
  ...(PRE_LAUNCH_HIDE_COACH_SESSIONS_NAV
    ? []
    : [{ label: "My Sessions", href: "/dashboard/sessions", icon: CalendarClock }]),
];

// PRE-LAUNCH: "Dashboard" hidden from the venue nav — that page is all
// dummy/mock data (see app/dashboard/page.tsx). Flip to false to restore.
// See PRE_LAUNCH_CHANGES.md.
const PRE_LAUNCH_HIDE_VENUE_DASHBOARD_NAV = true;

const venueNavItems = [
  ...(PRE_LAUNCH_HIDE_VENUE_DASHBOARD_NAV
    ? []
    : [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }]),
  { label: "My Profile", href: "/dashboard/profile", icon: UserRound },
  { label: "Manage Facilities/Amenities", href: "/dashboard/facilities", icon: Building2 },
];

const athleteNavItems = [{ label: "My Profile", href: "/dashboard/profile", icon: UserRound }];

// "My Family" only makes sense for parent accounts (User.isParent) — a
// plain athlete has nothing to manage there. Kept separate from
// navItemsByRole below since it depends on that runtime flag, not just role.
const athleteParentNavItems = [
  ...athleteNavItems,
  { label: "My Family", href: "/dashboard/family", icon: Users },
];

const navItemsByRole: Record<string, typeof coachNavItems> = {
  COACH: coachNavItems,
  VENUE: venueNavItems,
};

/**
 * One sport/city dropdown for the header's coach search. Shared by the
 * inline desktop bar and the stacked mobile menu — `stacked` only changes
 * the trigger's width/layout, not behaviour. Selecting the "All …" option
 * clears that filter.
 */
function HeaderFilterSelect({
  icon: Icon,
  value,
  onValueChange,
  allLabel,
  options,
  stacked = false,
}: {
  icon: LucideIcon;
  value: string;
  onValueChange: (value: string) => void;
  allLabel: string;
  options: readonly string[];
  stacked?: boolean;
}) {
  return (
    <Select value={value} onValueChange={(next) => onValueChange(next ?? allLabel)}>
      <SelectTrigger
        className={stacked ? `w-full justify-between ${filterTriggerClassName}` : filterTriggerClassName}
      >
        <span className="flex items-center gap-1.5">
          <Icon className="size-4" />
          <SelectValue placeholder={allLabel} />
        </span>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={allLabel}>{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sportFilter, setSportFilter] = useState<string>(ALL_SPORTS);
  const [cityFilter, setCityFilter] = useState<string>(ALL_CITIES);
  const pathname = usePathname();
  // The Elite Coaches page (/coaches) has its own sport/city/facility
  // filters, so the header's search sub-bar (and its scrolled pill) would
  // just be a redundant, non-functional copy there — hide it on that route.
  const isCoachesPage = pathname === "/coaches";
  const { user, loading: authLoading } = useAuthUser();
  const metadata = user?.user_metadata as
    | { full_name?: string; role?: string; is_parent?: boolean }
    | undefined;
  const displayName = metadata?.full_name ?? user?.email;
  // The CTA reflects the signed-in user's role, not which page rendered the
  // header — a logged-in coach should see "Find Venues" everywhere,
  // including the landing page, not just on their dashboard.
  const isCoach = metadata?.role === "COACH";
  const ctaLabel = isCoach ? "Find Venues" : "Find Coaches";
  // A logged-in coach has no use for the header's search bar anywhere in the
  // app (it's an athlete/venue-facing "find a coach/venue" tool, not
  // something a coach needs on their own dashboard or the landing pages) —
  // hide it for the whole session, not just on /coaches. Also hide it while
  // the session is still loading: `isCoach` reads as false until then, so
  // without this a coach would see the bar flash on before disappearing on
  // every navigation/hard refresh.
  const hideSearchBar =
    PRE_LAUNCH_HIDE_HEADER_SEARCH || isCoachesPage || isCoach || authLoading;
  // Carry the header's sport/city selection through to the Elite Coaches
  // page as query params so it opens pre-filtered (see CoachDirectory).
  const ctaHref = (() => {
    if (isCoach) return "#";
    const params = new URLSearchParams();
    if (sportFilter !== ALL_SPORTS) params.set("sport", sportFilter);
    if (cityFilter !== ALL_CITIES) params.set("city", cityFilter);
    const query = params.toString();
    return query ? `/coaches?${query}` : "/coaches";
  })();
  const navItems =
    metadata?.role === "ATHLETE"
      ? metadata.is_parent
        ? athleteParentNavItems
        : athleteNavItems
      : (metadata?.role && navItemsByRole[metadata.role]) || [];
  const hasMultipleNavItems = navItems.length > 1;
  const singleNavItem = navItems.length === 1 ? navItems[0] : null;
  const SingleNavIcon = singleNavItem?.icon;
  // Picks the most specific (longest) matching href, not just the first
  // match in declaration order — "/dashboard" is a prefix of every other
  // nav route, so a naive first-match would always resolve to the first item.
  const currentNavItem = navItems.reduce<(typeof navItems)[number] | undefined>(
    (best, item) => {
      const matches = pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (!matches) return best;
      if (!best || item.href.length > best.href.length) return item;
      return best;
    },
    undefined
  ) ?? navItems[0];
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 24);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setMobileOpen(false);
    window.location.href = "/";
  }

  return (
    <header
      className={`fixed left-0 top-0 z-50 w-full border-b border-border backdrop-blur-md transition-[background-color,box-shadow] duration-300 ${
        scrolled ? "bg-background/90 shadow-lg shadow-black/30" : "bg-background/60"
      }`}
    >
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="relative flex h-14 items-center justify-between gap-4">
          <Link href="/" className="flex flex-shrink-0 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="Athrivon" className="size-8" />
            <span className="text-xl font-bold tracking-wider text-[#1944F1]">
              ATHRIVON
            </span>
          </Link>

          {scrolled && !hideSearchBar && (
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 rounded-full border border-foreground/15 bg-foreground/5 py-2 pl-5 pr-2 shadow-md shadow-black/20 transition-colors hover:border-foreground/25 hover:bg-foreground/10 md:flex"
            >
              <span className="whitespace-nowrap text-sm font-semibold text-foreground">
                {sportFilter}
              </span>
              <span className="h-4 w-px flex-shrink-0 bg-foreground/15" />
              <span className="whitespace-nowrap text-sm font-medium text-muted-foreground">
                {cityFilter}
              </span>
              <span className="ml-1 flex size-8 flex-shrink-0 items-center justify-center rounded-full bg-primary">
                <Search className="size-4 text-primary-foreground" />
              </span>
            </button>
          )}

          <div className="hidden flex-shrink-0 items-center gap-4 md:flex">
            {user ? (
              <>
                <span className="text-sm text-muted-foreground">
                  Welcome, <span className="font-medium text-foreground">{displayName}</span>
                </span>
                {hasMultipleNavItems && currentNavItem && (
                  <DropdownMenu>
                    <DropdownMenuTrigger className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground transition-colors hover:text-foreground/80">
                      {currentNavItem.label}
                      <ChevronDown className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {navItems.map((item) => (
                        <DropdownMenuLinkItem key={item.href} render={<Link href={item.href} />}>
                          <item.icon className="size-4" />
                          {item.label}
                        </DropdownMenuLinkItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                {singleNavItem && SingleNavIcon && (
                  <Link
                    href={singleNavItem.href}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground transition-colors hover:text-foreground/80"
                  >
                    <SingleNavIcon className="size-4" />
                    {singleNavItem.label}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className={buttonVariants({ variant: "outline", size: "sm", className: "gap-1.5" })}
                >
                  <LogOut className="size-4" />
                  Log Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/sign-up?mode=login"
                  className="text-sm font-medium text-foreground/80 transition-colors hover:text-foreground"
                >
                  Log In
                </Link>
                <Link href="/sign-up" className={buttonVariants({ size: "sm" })}>
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="text-foreground md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>

        <AnimatePresence initial={false}>
          {!scrolled && !hideSearchBar && (
            <motion.div
              key="filters"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="hidden overflow-hidden md:block"
            >
              <div className="flex items-center justify-center gap-2 pb-2">
                <HeaderFilterSelect
                  icon={Star}
                  value={sportFilter}
                  onValueChange={setSportFilter}
                  allLabel={ALL_SPORTS}
                  options={sportOptions}
                />
                <HeaderFilterSelect
                  icon={MapPin}
                  value={cityFilter}
                  onValueChange={setCityFilter}
                  allLabel={ALL_CITIES}
                  options={cityOptions}
                />

                <Link
                  href={ctaHref}
                  className={buttonVariants({ className: "h-9 gap-1.5 rounded-2xl px-6 text-sm font-bold" })}
                >
                  <Search className="size-4" />
                  {ctaLabel}
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {mobileOpen && (
        <div className="space-y-3 border-t border-border px-4 py-4 md:hidden">
          {!hideSearchBar && (
            <>
              <HeaderFilterSelect
                icon={Star}
                value={sportFilter}
                onValueChange={setSportFilter}
                allLabel={ALL_SPORTS}
                options={sportOptions}
                stacked
              />
              <HeaderFilterSelect
                icon={MapPin}
                value={cityFilter}
                onValueChange={setCityFilter}
                allLabel={ALL_CITIES}
                options={cityOptions}
                stacked
              />

              <Link
                href={ctaHref}
                onClick={() => setMobileOpen(false)}
                className={buttonVariants({ className: "h-9 w-full gap-1.5 rounded-2xl text-sm font-bold" })}
              >
                <Search className="size-4" />
                {ctaLabel}
              </Link>

              <hr className="border-border" />
            </>
          )}

          {user ? (
            <>
              <p className="text-sm text-muted-foreground">
                Welcome, <span className="font-medium text-foreground">{displayName}</span>
              </p>
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={buttonVariants({
                    variant: "ghost",
                    className: "w-full justify-start gap-2",
                  })}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className={buttonVariants({ variant: "outline", className: "w-full gap-1.5" })}
              >
                <LogOut className="size-4" />
                Log Out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/sign-up?mode=login"
                onClick={() => setMobileOpen(false)}
                className={buttonVariants({ variant: "outline", className: "w-full" })}
              >
                Log In
              </Link>
              <Link
                href="/sign-up"
                onClick={() => setMobileOpen(false)}
                className={buttonVariants({ className: "w-full" })}
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
