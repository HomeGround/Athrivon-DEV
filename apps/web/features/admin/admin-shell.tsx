"use client";

import {
  BookOpen,
  CircleUser,
  ClipboardCheck,
  LogOut,
  ScrollText,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { signOutAdmin } from "@/lib/admin/session";
import { cn } from "@/lib/utils";
import { useAdmin } from "./admin-context";

type NavItem = { href: string; label: string; icon: LucideIcon; badge?: string };

const NAV_ITEMS: NavItem[] = [
  { href: "/curricula", label: "Curricula", icon: BookOpen },
  // Dummy count — replace with the real pending-review count once the API exists.
  { href: "/reviews", label: "Reviews", icon: ClipboardCheck, badge: "3" },
  { href: "/coaches", label: "Coaches", icon: Users },
  { href: "/admins", label: "Admins", icon: ShieldCheck },
  { href: "/logs", label: "Logs", icon: ScrollText },
  { href: "/account", label: "Account", icon: CircleUser },
];

/** Sidebar (top bar on small screens) + content area for the protected admin pages. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const me = useAdmin();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col border-b border-border bg-card md:sticky md:top-0 md:h-screen md:w-60 md:border-r md:border-b-0">
        <div className="flex items-center justify-between px-4 py-4 md:block md:py-6">
          <Link href="/curricula" className="font-heading text-2xl font-semibold tracking-wide">
            Athrivon <span className="text-muted-foreground">Admin</span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => void signOutAdmin()}
            aria-label="Sign out"
          >
            <LogOut />
          </Button>
        </div>

        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-1 md:flex-col md:overflow-visible md:pb-0">
          {NAV_ITEMS.map(({ href, label, icon: Icon, badge }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="size-4" />
                {label}
                {badge && (
                  <span className="ml-auto rounded-full bg-destructive px-1.5 text-[0.65rem] leading-4 font-semibold text-white">
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden border-t border-border p-3 md:block">
          <p className="truncate text-sm font-medium">{me.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">{me.email}</p>
          <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => void signOutAdmin()}>
            <LogOut /> Sign out
          </Button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
