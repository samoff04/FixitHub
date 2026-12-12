"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { preload } from "swr";
import useSWR from "swr";
import { CalendarDays, Compass, LayoutDashboard, MessageSquare, Network, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { NotificationBell } from "./notification-bell";
import { AccountMenu } from "./account-menu";
import { fetcher } from "@/lib/fetcher";
import { keys } from "@/lib/keys";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string; icon: LucideIcon; warm: string[] };

const links: NavLink[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    warm: [keys.discover("", [], [], 1), keys.connections, keys.events("", "", true), keys.profile("me")],
  },
  { href: "/discover", label: "Discover", icon: Compass, warm: [keys.discover("", [], [], 1), keys.connections] },
  { href: "/network", label: "Network", icon: Network, warm: [keys.connections, keys.teamRequests] },
  { href: "/teams", label: "Teams", icon: Users, warm: [keys.teams("", false)] },
  { href: "/events", label: "Events", icon: CalendarDays, warm: [keys.events("", "", true)] },
  { href: "/messages", label: "Messages", icon: MessageSquare, warm: [keys.conversations] },
];

const APP_ROUTES = [
  "/dashboard",
  "/discover",
  "/network",
  "/teams",
  "/events",
  "/messages",
  "/notifications",
  "/settings",
  "/profile",
  "/admin",
];

// Start loading a section's data as soon as someone hovers or touches its link,
// so the page has data by the time it renders. Throttled per key.
const warmedAt = new Map<string, number>();

function warm(list: string[]) {
  const now = Date.now();
  list.forEach((key) => {
    if (now - (warmedAt.get(key) ?? 0) < 10000) return;
    warmedAt.set(key, now);
    Promise.resolve(preload(key, fetcher)).catch(() => {});
  });
}

export function Navbar() {
  const { status } = useSession();
  const pathname = usePathname();
  const { data: convos } = useSWR(status === "authenticated" ? keys.conversations : null);
  const unread: number = (convos?.conversations ?? []).reduce((n: number, c: any) => n + (c.unreadCount ?? 0), 0);
  const { data: reqs } = useSWR(status === "authenticated" ? keys.teamRequests : null);
  const { data: conns } = useSWR(status === "authenticated" ? keys.connections : null);
  const pending: number = (reqs?.invites?.length ?? 0) + (reqs?.applications?.length ?? 0) + (conns?.incoming?.length ?? 0);
  const badgeFor = (href: string) => (href === "/messages" ? unread : href === "/network" ? pending : 0);

  const inApp = APP_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  if (!inApp || status === "unauthenticated") return null;

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-base/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
          <Link href="/dashboard" className="flex items-center gap-2.5" aria-label="FixitHub dashboard">
            <Image src="/logo.png" alt="" width={28} height={28} className="rounded-md" priority />
            <span className="text-[15px] font-semibold tracking-tight text-ink">FixitHub</span>
          </Link>

          <nav aria-label="Primary" className="hidden flex-1 items-center gap-1 md:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onMouseEnter={() => warm(link.warm)}
                onFocus={() => warm(link.warm)}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={cn(
                  "flex h-8 items-center rounded-md px-3 text-sm font-medium transition-colors",
                  isActive(link.href) ? "bg-raised text-ink" : "text-ink-muted hover:text-ink"
                )}
              >
                {link.label}
                {badgeFor(link.href) > 0 && (
                  <span className="ml-1.5 min-w-[18px] animate-pop rounded-full bg-brand px-1 text-center text-[11px] font-semibold leading-[18px] text-white">
                    {badgeFor(link.href)}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <NotificationBell />
            <AccountMenu />
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-base/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-6">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onTouchStart={() => warm(link.warm)}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                "flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                isActive(link.href) ? "text-ink" : "text-ink-faint"
              )}
            >
              <span className="relative">
                <link.icon size={19} className={isActive(link.href) ? "text-brand-text" : undefined} />
                {badgeFor(link.href) > 0 && <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-brand ring-2 ring-base" />}
              </span>
              {link.label === "Dashboard" ? "Home" : link.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}