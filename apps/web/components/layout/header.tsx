"use client";

import {
  CalendarClock,
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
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

const coachNavItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "My Students", href: "/dashboard/students", icon: Users },
  { label: "My Sessions", href: "/dashboard/sessions", icon: CalendarClock },
  { label: "My Profile", href: "/dashboard/profile", icon: UserRound },
  { label: "My Journeys", href: "/dashboard/journeys", icon: Compass },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const user = useAuthUser();
  const metadata = user?.user_metadata as { full_name?: string; role?: string } | undefined;
  const displayName = metadata?.full_name ?? user?.email;
  // The CTA reflects the signed-in user's role, not which page rendered the
  // header — a logged-in coach should see "Find Venues" everywhere,
  // including the landing page, not just on their dashboard.
  const isCoach = metadata?.role === "COACH";
  const ctaLabel = isCoach ? "Find Venues" : "Find Coaches";
  const ctaHref = isCoach ? "#" : "/coaches";
  // Picks the most specific (longest) matching href, not just the first
  // match in declaration order — "/dashboard" is a prefix of every other
  // coach route, so a naive first-match would always resolve to "Dashboard".
  const currentNavItem = coachNavItems.reduce<(typeof coachNavItems)[number] | undefined>(
    (best, item) => {
      const matches = pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (!matches) return best;
      if (!best || item.href.length > best.href.length) return item;
      return best;
    },
    undefined
  ) ?? coachNavItems[0];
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

          {scrolled && (
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 rounded-full border border-foreground/15 bg-foreground/5 py-2 pl-5 pr-2 shadow-md shadow-black/20 transition-colors hover:border-foreground/25 hover:bg-foreground/10 md:flex"
            >
              <span className="whitespace-nowrap text-sm font-semibold text-foreground">
                All Sports
              </span>
              <span className="h-4 w-px flex-shrink-0 bg-foreground/15" />
              <span className="whitespace-nowrap text-sm font-medium text-muted-foreground">
                All Cities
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
                {isCoach && (
                  <DropdownMenu>
                    <DropdownMenuTrigger className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground transition-colors hover:text-foreground/80">
                      {currentNavItem.label}
                      <ChevronDown className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {coachNavItems.map((item) => (
                        <DropdownMenuLinkItem key={item.href} render={<Link href={item.href} />}>
                          <item.icon className="size-4" />
                          {item.label}
                        </DropdownMenuLinkItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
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
          {!scrolled && (
            <motion.div
              key="filters"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="hidden overflow-hidden md:block"
            >
              <div className="flex items-center justify-center gap-2 pb-2">
                <Select>
                  <SelectTrigger className={filterTriggerClassName}>
                    <Star className="size-4" />
                    <SelectValue placeholder="All Sports" />
                  </SelectTrigger>
                  <SelectContent>
                    {sportOptions.map((sport) => (
                      <SelectItem key={sport} value={sport}>
                        {sport}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select>
                  <SelectTrigger className={filterTriggerClassName}>
                    <MapPin className="size-4" />
                    <SelectValue placeholder="All Cities" />
                  </SelectTrigger>
                  <SelectContent>
                    {cityOptions.map((city) => (
                      <SelectItem key={city} value={city}>
                        {city}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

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
          <Select>
            <SelectTrigger className={`w-full justify-between ${filterTriggerClassName}`}>
              <span className="flex items-center gap-1.5">
                <Star className="size-4" />
                <SelectValue placeholder="All Sports" />
              </span>
            </SelectTrigger>
            <SelectContent>
              {sportOptions.map((sport) => (
                <SelectItem key={sport} value={sport}>
                  {sport}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select>
            <SelectTrigger className={`w-full justify-between ${filterTriggerClassName}`}>
              <span className="flex items-center gap-1.5">
                <MapPin className="size-4" />
                <SelectValue placeholder="All Cities" />
              </span>
            </SelectTrigger>
            <SelectContent>
              {cityOptions.map((city) => (
                <SelectItem key={city} value={city}>
                  {city}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Link
            href={ctaHref}
            onClick={() => setMobileOpen(false)}
            className={buttonVariants({ className: "h-9 w-full gap-1.5 rounded-2xl text-sm font-bold" })}
          >
            <Search className="size-4" />
            {ctaLabel}
          </Link>

          <hr className="border-border" />

          {user ? (
            <>
              <p className="text-sm text-muted-foreground">
                Welcome, <span className="font-medium text-foreground">{displayName}</span>
              </p>
              {isCoach &&
                coachNavItems.map((item) => (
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
