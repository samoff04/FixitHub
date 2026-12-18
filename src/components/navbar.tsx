"use client";

import { ThemeToggle } from "./theme";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { preload } from "swr";
import useSWR from "swr";
import { CalendarDays, Compass, LayoutDashboard, MessageSquare, Network, Rocket, Search, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { NotificationBell } from "./notification-bell";
import { AccountMenu } from "./account-menu";
import { fetcher } from "@/lib/fetcher";
import { keys } from "@/lib/keys";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string; icon: LucideIcon; warm: string[]; tone: string; desktopOnly?: boolean };

const links: NavLink[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    tone: "text-brand-text",
    icon: LayoutDashboard,
    warm: [keys.discover("", [], [], 1), keys.connections, keys.events("", "", true), keys.profile("me")],
  },
  { href: "/discover", label: "Discover", tone: "text-sky-500", icon: Compass, warm: [keys.discover("", [], [], 1), keys.connections] },
  { href: "/network", label: "Network", tone: "text-emerald-500", icon: Network, warm: [keys.connections, keys.teamRequests] },
  { href: "/teams", label: "Teams", tone: "text-violet-500", icon: Users, warm: [keys.teams("", false)] },
  { href: "/events", label: "Events", tone: "text-amber-500", icon: CalendarDays, warm: [keys.events("", "", true)] },
  { href: "/showcase", label: "Showcase", tone: "text-teal-600 dark:text-teal-400", icon: Rocket, warm: [], desktopOnly: true },
  { href: "/messages", label: "Messages", tone: "text-pink-500", icon: MessageSquare, warm: [keys.conversations] },
];

const APP_ROUTES = [
  "/dashboard",
  "/discover",
  "/network",
  "/teams",
  "/events",
  "/showcase",
  "/messages",
  "/notifications",
  "/settings",
  "/profile",
];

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
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const inApp = APP_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  if (!inApp || status === "unauthenticated") return null;

  const openPalette = () => window.dispatchEvent(new Event("fixithub:palette"));

  return (
    <>
      <aside aria-label="Sidebar" className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-line bg-surface md:flex">
        <Link href="/dashboard" className="flex h-14 items-center gap-2.5 px-5" aria-label="FixitHub dashboard">
          <Image src="/logo.png" alt="" width={26} height={26} className="rounded-lg" priority />
          <span className="font-display text-[15px] font-semibold tracking-tight text-ink">FixitHub</span>
        </Link>

        <div className="px-3">
          <button
            type="button"
            onClick={openPalette}
            aria-label="Open command menu"
            className="flex h-9 w-full items-center gap-2 rounded-lg border border-line bg-raised/60 px-2.5 text-[13px] text-ink-faint transition-colors hover:border-line-strong hover:text-ink-muted"
          >
            <Search size={14} />
            Search
            <kbd className="ml-auto whitespace-nowrap rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">Ctrl K</kbd>
          </button>
        </div>

        <nav aria-label="Primary" className="mt-4 flex-1 space-y-0.5 overflow-y-auto px-3">
          {links.map((link) => {
            const active = isActive(link.href);
            const count = badgeFor(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onMouseEnter={() => warm(link.warm)}
                onFocus={() => warm(link.warm)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium transition-colors",
                  active ? "bg-raised text-ink" : "text-ink-muted hover:bg-raised/70 hover:text-ink"
                )}
              >
                <link.icon size={17} className={cn(link.tone, !active && "opacity-80")} />
                {link.label}
                {count > 0 && (
                  <span className="ml-auto min-w-[18px] rounded-full bg-brand px-1.5 text-center text-[10px] font-semibold leading-[18px] text-white">{count}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-line p-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">Quick</span>
            <div className="flex items-center">
              <ThemeToggle className="h-8 w-8" />
              <NotificationBell placement="side" />
            </div>
          </div>
          <AccountMenu variant="sidebar" />
        </div>
      </aside>

      <header className="sticky top-0 z-40 flex h-14 items-center gap-1 border-b border-line bg-surface/90 px-4 backdrop-blur-xl md:hidden">
        <Link href="/dashboard" className="flex items-center gap-2.5" aria-label="FixitHub dashboard">
          <Image src="/logo.png" alt="" width={26} height={26} className="rounded-lg" priority />
          <span className="font-display text-[15px] font-semibold tracking-tight text-ink">FixitHub</span>
        </Link>
        <div className="ml-auto flex items-center">
          <button
            type="button"
            onClick={openPalette}
            aria-label="Open command menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-ink/[0.07] hover:text-ink"
          >
            <Search size={17} />
          </button>
          <ThemeToggle />
          <NotificationBell />
          <AccountMenu />
        </div>
      </header>

      <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-6">
          {links.filter((l) => !l.desktopOnly).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onTouchStart={() => warm(link.warm)}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                "flex h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors",
                isActive(link.href) ? "text-ink" : "text-ink-faint"
              )}
            >
              <span className="relative">
                <link.icon size={19} className={isActive(link.href) ? link.tone : undefined} />
                {badgeFor(link.href) > 0 && <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-brand ring-2 ring-surface" />}
              </span>
              {link.label === "Dashboard" ? "Home" : link.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
