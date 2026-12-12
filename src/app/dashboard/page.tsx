"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { useSession } from "next-auth/react";
import { ArrowRight, CalendarDays, Check, Compass, Plus, UserPlus, Users } from "lucide-react";
import { Page } from "@/components/page-shell";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui";
import { ConnectionRequests } from "@/components/connection-requests";
import { TeamRequestsPanel } from "@/components/team-requests-panel";
import { UserCard } from "@/components/user-card";
import { EventCard } from "@/components/event-card";
import { buttonStyles } from "@/lib/button-styles";
import { keys } from "@/lib/keys";
import { cn } from "@/lib/utils";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [greeting, setGreeting] = useState("Welcome back");

  useEffect(() => {
    setGreeting(getGreeting());
  }, []);

  const { data: discover, isLoading: loadingDiscover } = useSWR(keys.discover("", [], [], 1));
  const { data: connections } = useSWR(keys.connections);
  const { data: events, isLoading: loadingEvents } = useSWR(keys.events("", "", true));
  const { data: profile } = useSWR(keys.profile("me"));

  const firstName = session?.user?.name?.split(" ")[0] ?? "there";

  const stats = [
    { label: "Connections", value: connections?.connections?.length, icon: Users },
    { label: "Pending requests", value: connections?.incoming?.length, icon: UserPlus },
    { label: "Upcoming events", value: events?.events?.length, icon: CalendarDays },
  ];

  const me = profile?.user;
  const checklist = me
    ? [
        { label: "Write a short bio", done: !!me.bio?.trim() },
        { label: "Add your college", done: !!me.college?.trim() },
        { label: "List at least 3 skills", done: (me.skills?.length ?? 0) >= 3 },
        { label: "Pick your roles", done: (me.roles?.length ?? 0) > 0 },
        { label: "Set your goals", done: (me.goals?.length ?? 0) > 0 },
      ]
    : [];
  const completed = checklist.filter((item) => item.done).length;
  const showChecklist = checklist.length > 0 && completed < checklist.length;

  return (
    <Page>
      <PageHeader
        title={`${greeting}, ${firstName}`}
        description="Here's what's happening across your network."
        actions={
          <Link href="/discover" className={buttonStyles()}>
            <Compass size={15} /> Find teammates
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label} className="flex items-center gap-4 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-raised text-brand-text">
              <stat.icon size={18} />
            </span>
            <div>
              <p className="text-xs text-ink-faint">{stat.label}</p>
              {stat.value === undefined ? (
                <Skeleton className="mt-1 h-6 w-8" />
              ) : (
                <p className="text-2xl font-semibold tabular-nums text-ink">{stat.value}</p>
              )}
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-10">
          <ConnectionRequests />
      <div className="mt-4 empty:hidden"><TeamRequestsPanel /></div>

          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-medium text-ink">Recommended teammates</h2>
              <Link href="/discover" className="flex items-center gap-1 text-sm text-brand-text hover:underline">
                See all <ArrowRight size={14} />
              </Link>
            </div>
            {loadingDiscover && !discover ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-56 rounded-xl" />
                ))}
              </div>
            ) : discover?.users?.length ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {discover.users.slice(0, 3).map((u: any) => (
                  <UserCard key={u.id} user={u} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Users}
                title="No suggestions yet"
                description="Suggestions appear as more students join and complete their profiles."
              />
            )}
          </section>

          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-medium text-ink">Upcoming events</h2>
              <Link href="/events" className="flex items-center gap-1 text-sm text-brand-text hover:underline">
                See all <ArrowRight size={14} />
              </Link>
            </div>
            {loadingEvents && !events ? (
              <div className="grid gap-4 md:grid-cols-2">
                {Array.from({ length: 2 }).map((_, i) => (
                  <Skeleton key={i} className="h-36 rounded-xl" />
                ))}
              </div>
            ) : events?.events?.length ? (
              <div className="grid gap-4 md:grid-cols-2">
                {events.events.slice(0, 4).map((e: any) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="No upcoming events"
                description="Host one and invite people to form teams around it."
                action={
                  <Link href="/events" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                    <Plus size={14} /> Create an event
                  </Link>
                }
              />
            )}
          </section>
        </div>

        <aside className="space-y-4">
          {showChecklist && (
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-ink">Complete your profile</h2>
                <span className="text-xs tabular-nums text-ink-faint">
                  {completed}/{checklist.length}
                </span>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-brand transition-all"
                  style={{ width: `${(completed / checklist.length) * 100}%` }}
                />
              </div>
              <ul className="mt-4 space-y-2.5">
                {checklist.map((item) => (
                  <li key={item.label} className="flex items-center gap-2.5 text-[13px]">
                    <span
                      className={cn(
                        "flex h-4 w-4 items-center justify-center rounded-full border",
                        item.done ? "border-brand bg-brand text-white" : "border-line-strong"
                      )}
                    >
                      {item.done && <Check size={10} />}
                    </span>
                    <span className={item.done ? "text-ink-faint line-through" : "text-ink-muted"}>{item.label}</span>
                  </li>
                ))}
              </ul>
              <Link href="/profile/me" className={buttonStyles({ variant: "secondary", size: "sm", className: "mt-4 w-full" })}>
                Edit profile
              </Link>
            </Card>
          )}

          <Card>
            <h2 className="text-sm font-medium text-ink">Quick actions</h2>
            <div className="mt-3 space-y-1.5">
              <Link href="/teams" className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm text-ink-muted transition-colors hover:bg-raised hover:text-ink">
                Start a team <ArrowRight size={14} />
              </Link>
              <Link href="/events" className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm text-ink-muted transition-colors hover:bg-raised hover:text-ink">
                Host an event <ArrowRight size={14} />
              </Link>
              <Link href="/discover" className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm text-ink-muted transition-colors hover:bg-raised hover:text-ink">
                Browse people <ArrowRight size={14} />
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </Page>
  );
}