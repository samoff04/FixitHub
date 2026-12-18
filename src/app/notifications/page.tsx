"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, Trash2 } from "lucide-react";
import { Page } from "@/components/page-shell";
import { Button, Card, EmptyState, PageHeader, Segmented, Skeleton } from "@/components/ui";
import { NotificationIcon } from "@/components/notification-icon";
import { useNotifications } from "@/hooks/client-hooks";
import { api } from "@/lib/api";
import { cn, timeAgo } from "@/lib/utils";

export default function NotificationsPage() {
  const { notifications, unreadCount, isLoading, mutate } = useNotifications();
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const items = filter === "unread" ? notifications.filter((n: any) => !n.isRead) : notifications;

  async function markRead(id: string, isRead: boolean) {
    if (isRead) return;
    await api(`/api/notifications/${id}`, { method: "PATCH" }).catch(() => {});
    mutate();
  }

  async function remove(id: string) {
    await api(`/api/notifications/${id}`, { method: "DELETE" }).catch(() => {});
    mutate();
  }

  async function markAll() {
    await api("/api/notifications", { method: "PATCH" }).catch(() => {});
    mutate();
  }

  return (
    <Page size="md">
      <PageHeader
        title="Notifications"
        description="Requests, team updates and messages that need your attention."
        actions={
          <Button variant="secondary" size="sm" disabled={unreadCount === 0} onClick={markAll}>
            Mark all as read
          </Button>
        }
      />

      <div className="mb-4">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "unread", label: unreadCount > 0 ? `Unread (${unreadCount})` : "Unread" },
          ]}
        />
      </div>

      {isLoading && notifications.length === 0 ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === "unread" ? "No unread notifications" : "Nothing here yet"}
          description="You'll see connection requests, team activity and more here."
        />
      ) : (
        <div className="rounded-xl border border-line bg-surface ">
          <ul className="divide-y divide-line">
            {items.map((n: any) => (
              <li key={n.id} className={cn("flex items-start gap-3 px-4 py-3.5", !n.isRead && "bg-brand-soft")}>
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-raised text-ink-muted">
                  <NotificationIcon type={n.type} />
                </span>
                <Link
                  href={n.link ?? "/notifications"}
                  onClick={() => markRead(n.id, n.isRead)}
                  className="min-w-0 flex-1"
                >
                  <p className="text-sm text-ink">{n.title}</p>
                  <p className="text-[13px] text-ink-muted">{n.body}</p>
                  <p className="mt-0.5 text-[11px] text-ink-faint">{timeAgo(n.createdAt)}</p>
                </Link>
                {!n.isRead && <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />}
                <button
                  type="button"
                  onClick={() => remove(n.id)}
                  aria-label="Delete notification"
                  className="mt-1 text-ink-faint transition-colors hover:text-rose-700 dark:hover:text-rose-300"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Page>
  );
}