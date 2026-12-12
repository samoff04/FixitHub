"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useNotifications } from "@/hooks/client-hooks";
import { api } from "@/lib/api";
import { cn, timeAgo } from "@/lib/utils";
import { NotificationIcon } from "./notification-icon";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { notifications, unreadCount, mutate } = useNotifications();

  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  async function markRead(id: string, isRead: boolean) {
    setOpen(false);
    if (isRead) return;
    await api(`/api/notifications/${id}`, { method: "PATCH" }).catch(() => {});
    mutate();
  }

  async function markAllRead() {
    await api("/api/notifications", { method: "PATCH" }).catch(() => {});
    mutate();
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-raised hover:text-ink"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold text-white ring-2 ring-base">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] animate-pop overflow-hidden rounded-xl border border-line bg-surface shadow-pop">
          <div className="flex items-center justify-between px-4 py-3">
            <p className="text-sm font-medium text-ink">Notifications</p>
            {unreadCount > 0 && (
              <button type="button" onClick={markAllRead} className="text-xs text-brand-text hover:underline">
                Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto border-t border-line">
            {notifications.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-ink-muted">You're all caught up.</p>
            ) : (
              notifications.slice(0, 8).map((n: any) => (
                <Link
                  key={n.id}
                  href={n.link ?? "/notifications"}
                  onClick={() => markRead(n.id, n.isRead)}
                  className={cn(
                    "flex gap-3 border-b border-line px-4 py-3 transition-colors last:border-b-0 hover:bg-raised",
                    !n.isRead && "bg-brand-soft/40"
                  )}
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-raised text-ink-muted">
                    <NotificationIcon type={n.type} size={14} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-ink">{n.title}</span>
                    <span className="block truncate text-[13px] text-ink-muted">{n.body}</span>
                    <span className="mt-0.5 block text-[11px] text-ink-faint">{timeAgo(n.createdAt)}</span>
                  </span>
                  {!n.isRead && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand" />}
                </Link>
              ))
            )}
          </div>

          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-line px-4 py-2.5 text-center text-[13px] text-ink-muted transition-colors hover:text-ink"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}