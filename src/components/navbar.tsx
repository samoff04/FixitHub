"use client";

import { ThemeToggle } from "./theme";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { preload } from "swr";
import useSWR from "swr";
import { CalendarDays, Compass, LayoutDashboard, MessageSquare, Network, Search, Users } from "lucide-react";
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

  const refs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const activeHref = links.find((l) => isActive(l.href))?.href;

  useEffect(() => {
    const measure = () => {
      const el = activeHref ? refs.current[activeHref] : null;
      setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    };
    measure();
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure).catch(() => {});
    const t = window.setTimeout(measure, 400);
    return () => {
      window.removeEventListener("resize", measure);
      window.clearTimeout(t);
    };
  }, [activeHref, unread, pending]);

  const inApp = APP_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  if (!inApp || status === "unauthenticated") return null;

  const openPalette = () => window.dispatchEvent(new Event("fixithub:palette"));

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
        <div className="pointer-events-auto flex h-14 w-full max-w-[920px] animate-nav-in items-center gap-2 rounded-2xl bg-surface/90 pl-3 pr-2 shadow-float backdrop-blur-xl">
          <Link href="/dashboard" className="mr-1 flex items-center gap-2.5 pr-2" aria-label="FixitHub dashboard">
            <Image src="/logo.png" alt="" width={28} height={28} className="rounded-lg" priority />
            <span className="hidden font-display text-[15px] font-semibold tracking-tight text-ink sm:block">FixitHub</span>
          </Link>

          <nav aria-label="Primary" className="relative hidden flex-1 items-center gap-0.5 md:flex">
            {pill && (
              <span
                aria-hidden="true"
                className="absolute inset-y-0 my-auto h-8 rounded-full bg-ink transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ left: pill.left, width: pill.width }}
              />
            )}
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                ref={(el) => {
                  refs.current[link.href] = el;
                }}
                onMouseEnter={() => warm(link.warm)}
                onFocus={() => warm(link.warm)}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={cn(
                  "relative z-10 flex h-8 items-center rounded-lg px-3 text-[13px] font-medium transition-colors",
                  isActive(link.href) ? "text-ink-on" : "text-ink-muted hover:text-ink"
                )}
              >
                {link.label}
                {badgeFor(link.href) > 0 && (
                  <span className="ml-1.5 min-w-[17px] animate-pop rounded-full bg-brand px-1 text-center text-[10px] font-semibold leading-[17px] text-white">
                    {badgeFor(link.href)}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={openPalette}
              aria-label="Open command menu"
              className="hidden h-9 items-center gap-2 rounded-xl bg-ink/[0.04] px-3 text-[13px] text-ink-faint ring-1 ring-inset ring-ink/[0.08] transition-colors hover:bg-ink/[0.08] hover:text-ink-muted xl:flex"
            >
              <Search size={14} />
              Search
              <kbd className="ml-3 rounded-md bg-ink/[0.08] px-1.5 py-0.5 whitespace-nowrap font-mono text-[10px] text-ink-muted">Ctrl K</kbd>
            </button>
            <button
              type="button"
              onClick={openPalette}
              aria-label="Open command menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-ink/[0.07] hover:text-ink xl:hidden"
            >
              <Search size={17} />
            </button>
            <ThemeToggle />
            <NotificationBell />
            <AccountMenu />
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="pointer-events-auto grid w-full max-w-md grid-cols-6 rounded-2xl bg-surface/90 p-1 shadow-float backdrop-blur-xl">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onTouchStart={() => warm(link.warm)}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                "flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition-colors",
                isActive(link.href) ? "bg-ink text-ink-on" : "text-ink-faint"
              )}
            >
              <span className="relative">
                <link.icon size={18} />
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
