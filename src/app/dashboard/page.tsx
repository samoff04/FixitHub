"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { useSession } from "next-auth/react";
import { ArrowRight, CalendarDays, Check, Compass, Plus, Users } from "lucide-react";
import { Page } from "@/components/page-shell";
import { Card, EmptyState, EventTypeTag, PageHeader, RowList, SectionTitle, Skeleton } from "@/components/ui";
import { ConnectionRequests } from "@/components/connection-requests";
import { TeamRequestsPanel } from "@/components/team-requests-panel";
import { UserCard } from "@/components/user-card";
import { EventCard } from "@/components/event-card";
import { CountUp, FitRing } from "@/components/motion";
import { buttonStyles } from "@/lib/button-styles";
import { keys } from "@/lib/keys";
import { cn } from "@/lib/utils";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function daysUntil(date: string) {
  const ms = new Date(date).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86400000));
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [greeting, setGreeting] = useState("Welcome back");
  useEffect(() => setGreeting(getGreeting()), []);

  const { data: discover, isLoading: loadingDiscover } = useSWR(keys.discover("", [], [], 1));
  const { data: connections } = useSWR(keys.connections);
  const { data: events, isLoading: loadingEvents } = useSWR(keys.events("", "", true));
  const { data: profile } = useSWR(keys.profile("me"));
  const { data: teamReqs } = useSWR(keys.teamRequests);

  const firstName = session?.user?.name?.split(" ")[0] ?? "there";
  const eventList: any[] = events?.events ?? [];
  const featured = eventList.find((e) => e.isJoined) ?? eventList[0];

  const stats = [
    { label: "Connections", dot: "bg-emerald-500", value: connections?.connections?.length },
    { label: "Waiting on you", dot: "bg-brand", value: (connections?.incoming?.length ?? 0) + (teamReqs?.invites?.length ?? 0) + (teamReqs?.applications?.length ?? 0) },
    { label: "Upcoming events", dot: "bg-amber-500", value: events ? eventList.length : undefined },
  ];

  const me = profile?.user;
  const checklist = me
    ? [
        { label: "Write a short bio", done: !!me.bio?.trim() },
        { label: "Add your college", done: !!me.college?.trim() },
        { label: "List at least 3 skills", done: (me.skills?.length ?? 0) >= 3 },
        { label: "Pick your roles", done: (me.roles?.length ?? 0) > 0 },
        { label: "Set your goals", done: (me.goals?.length ?? 0) > 0 },
        { label: "Set your availability", done: (me.availability?.length ?? 0) > 0 },
      ]
    : [];
  const completed = checklist.filter((item) => item.done).length;
  const showChecklist = checklist.length > 0 && completed < checklist.length;

  return (
    <Page>
      <PageHeader
        title={`${greeting}, ${firstName}`}
        description="Here's what needs your attention, and who to team up with next."
        actions={
          <>
            <Link href="/teams?new=1" className={buttonStyles({ variant: "secondary" })}>
              <Plus size={15} /> New team
            </Link>
            <Link href="/discover" className={buttonStyles()}>
              <Compass size={15} /> Find teammates
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {stats.map((stat) => (
          <div key={stat.label} className="px-4 py-4 sm:px-6">
            <p className="flex items-center gap-2 text-xs font-medium text-ink-muted">
              <span className={cn("h-2 w-2 rounded-full", stat.dot)} />
              {stat.label}
            </p>
            {stat.value === undefined ? (
              <Skeleton className="mt-2 h-8 w-10" />
            ) : (
              <p className="mt-1.5 font-display text-3xl font-semibold tabular-nums tracking-tight text-ink">
                <CountUp value={stat.value} />
              </p>
            )}
          </div>
        ))}
      </div>

      <section className="mt-8">
        <SectionTitle title={featured?.isJoined ? "Your next event" : "Next event"} />
        {loadingEvents && !events ? (
          <Skeleton className="h-28 rounded-xl" />
        ) : featured ? (
          <Link href={`/events/${featured.id}`} className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-line-strong sm:flex-row sm:items-center">
            <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-line bg-raised">
              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-text">{new Date(featured.startDate).toLocaleString(undefined, { month: "short" })}</span>
              <span className="font-display text-xl font-semibold leading-none text-ink">{new Date(featured.startDate).getDate()}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-[16px] font-semibold text-ink">{featured.title}</h2>
                <EventTypeTag type={featured.type} />
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-ink-muted">
                <span className="flex items-center gap-1.5"><Users size={14} /> {featured._count?.participants ?? 0} going</span>
                {(featured.seekingCount ?? 0) > 0 && (
                  <span className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-signal" /> {featured.seekingCount} looking for a team
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-5">
              <div className="text-right">
                <p className="font-display text-2xl font-semibold leading-none tabular-nums text-ink"><CountUp value={daysUntil(featured.startDate)} /></p>
                <p className="mt-1 text-xs text-ink-faint">days to go</p>
              </div>
              <span className="flex items-center gap-1.5 text-sm font-medium text-brand-text">
                {featured.isJoined ? "Team Builder" : "View"} <ArrowRight size={15} />
              </span>
            </div>
          </Link>
        ) : (
          <EmptyState icon={CalendarDays} title="No upcoming events" description="Host one and invite people to form teams around it." action={<Link href="/events?new=1" className={buttonStyles({ variant: "secondary", size: "sm" })}><Plus size={14} /> Host an event</Link>} />
        )}
      </section>

      <div className="mt-8 grid min-w-0 grid-cols-1 gap-4 empty:hidden lg:grid-cols-2">
        <ConnectionRequests />
        <TeamRequestsPanel />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0 space-y-10">
          <section>
            <SectionTitle
              title="Recommended teammates"
              action={
                <Link href="/discover" className="flex items-center gap-1 text-sm text-brand-text hover:underline">
                  See all <ArrowRight size={14} />
                </Link>
              }
            />
            {loadingDiscover && !discover ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 rounded-xl" />
                ))}
              </div>
            ) : discover?.users?.length ? (
              <RowList>
                {discover.users.slice(0, 4).map((u: any) => (
                  <UserCard key={u.id} user={u} />
                ))}
              </RowList>
            ) : (
              <EmptyState icon={Users} title="No suggestions yet" description="Suggestions appear as more students join and complete their profiles." />
            )}
          </section>

          {eventList.length > 1 && (
            <section>
              <SectionTitle
                title="More events"
                action={
                  <Link href="/events" className="flex items-center gap-1 text-sm text-brand-text hover:underline">
                    See all <ArrowRight size={14} />
                  </Link>
                }
              />
              <RowList>
                {eventList.filter((e) => e.id !== featured?.id).slice(0, 4).map((e: any) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </RowList>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          {showChecklist && (
            <Card>
              <div className="flex items-center gap-4">
                <FitRing value={Math.round((completed / checklist.length) * 100)} size={56} stroke={5} label="Profile complete" />
                <div>
                  <h2 className="font-display text-[15px] font-semibold tracking-tight text-ink">Complete your profile</h2>
                  <p className="text-xs text-ink-faint">A fuller profile ranks better in matches.</p>
                </div>
              </div>
              <ul className="mt-5 space-y-2.5">
                {checklist.map((item) => (
                  <li key={item.label} className="flex items-center gap-2.5 text-[13px]">
                    <span className={cn("flex h-4 w-4 items-center justify-center rounded-full ring-1 ring-inset", item.done ? "bg-signal text-white ring-signal" : "ring-ink/15")}>
                      {item.done && <Check size={10} />}
                    </span>
                    <span className={item.done ? "text-ink-faint line-through" : "text-ink-muted"}>{item.label}</span>
                  </li>
                ))}
              </ul>
              <Link href="/profile/me" className={buttonStyles({ variant: "secondary", size: "sm", className: "mt-5 w-full" })}>
                Edit profile
              </Link>
            </Card>
          )}
        </aside>
      </div>
    </Page>
  );
}
