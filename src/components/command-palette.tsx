"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import {
  Bell, CalendarDays, Rocket, Moon, Compass, CornerDownLeft, LayoutDashboard, MessageSquare, Network, Plus, Search, Settings, User, Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Avatar } from "./ui";
import { useDebounce } from "@/hooks/use-debounce";
import { toggleTheme } from "./theme";
import { keys } from "@/lib/keys";
import { cn } from "@/lib/utils";

type Item = { id: string; label: string; hint?: string; icon?: LucideIcon; href: string; group: string; avatar?: { name: string; src?: string | null } };

const PAGES: Item[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/dashboard", group: "Go to" },
  { id: "discover", label: "Discover people", icon: Compass, href: "/discover", group: "Go to" },
  { id: "network", label: "Network", icon: Network, href: "/network", group: "Go to" },
  { id: "teams", label: "Teams", icon: Users, href: "/teams", group: "Go to" },
  { id: "events", label: "Events", icon: CalendarDays, href: "/events", group: "Go to" },
  { id: "showcase", label: "Showcase", icon: Rocket, href: "/showcase", group: "Go to" },
  { id: "messages", label: "Messages", icon: MessageSquare, href: "/messages", group: "Go to" },
  { id: "notifications", label: "Notifications", icon: Bell, href: "/notifications", group: "Go to" },
  { id: "profile", label: "Your profile", icon: User, href: "/profile/me", group: "Go to" },
  { id: "settings", label: "Settings", icon: Settings, href: "/settings", group: "Go to" },
  { id: "new-team", label: "Create a team", hint: "Action", icon: Plus, href: "/teams?new=1", group: "Actions" },
  { id: "new-event", label: "Host an event", hint: "Action", icon: Plus, href: "/events?new=1", group: "Actions" },
  { id: "toggle-theme", label: "Toggle light / dark theme", hint: "Action", icon: Moon, href: "", group: "Actions" },
];

export function CommandPalette() {
  const router = useRouter();
  const { status } = useSession();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounced = useDebounce(q.trim(), 200);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("fixithub:palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("fixithub:palette", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const { data: people } = useSWR(open && status === "authenticated" && debounced.length >= 2 ? keys.discover(debounced, [], [], 1) : null);

  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const pages = PAGES.filter((p) => !needle || p.label.toLowerCase().includes(needle));
    const folks: Item[] = ((people?.users ?? []) as any[]).slice(0, 4).map((u) => ({
      id: "u-" + u.id,
      label: u.name,
      hint: `@${u.username}`,
      href: `/profile/${u.id}`,
      group: "People",
      avatar: { name: u.name, src: u.avatarUrl },
    }));
    return [...folks, ...pages];
  }, [q, people]);

  useEffect(() => setActive(0), [q]);

  if (!open || status !== "authenticated") return null;

  const go = (item: Item) => {
    setOpen(false);
    if (item.id === "toggle-theme") return toggleTheme();
    router.push(item.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && items[active]) {
      e.preventDefault();
      go(items[active]);
    }
  };

  let lastGroup = "";
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[14vh]" role="dialog" aria-modal="true" aria-label="Command menu">
      <button type="button" aria-label="Close" className="absolute inset-0 animate-fade-in bg-ink/30 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div className="relative w-full max-w-xl animate-pop overflow-hidden rounded-2xl bg-surface shadow-pop" onKeyDown={onKeyDown}>
        <div className="flex items-center gap-3 border-b border-ink/[0.08] px-4">
          <Search size={16} className="text-ink-faint" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search people, or jump to a page…"
            className="h-14 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-faint focus:outline-none"
          />
          <kbd className="rounded-md bg-ink/[0.08] px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">Esc</kbd>
        </div>
        <ul className="max-h-[340px] overflow-y-auto p-2">
          {items.length === 0 && <li className="px-3 py-8 text-center text-sm text-ink-muted">Nothing matches “{q}”.</li>}
          {items.map((item, i) => {
            const header = item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            const Icon = item.icon;
            return (
              <li key={item.id}>
                {header && <p className="px-3 pb-1 pt-3 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">{header}</p>}
                <button
                  type="button"
                  onMouseMove={() => setActive(i)}
                  onClick={() => go(item)}
                  className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors", i === active ? "bg-ink/[0.08] text-ink" : "text-ink-muted")}
                >
                  {item.avatar ? <Avatar name={item.avatar.name} src={item.avatar.src} size={22} /> : Icon ? <Icon size={16} className="text-ink-faint" /> : null}
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.hint && <span className="text-xs text-ink-faint">{item.hint}</span>}
                  {i === active && <CornerDownLeft size={13} className="text-ink-faint" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
