"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CalendarDays, CalendarPlus, Check, Link2, MapPin, Plus, Users } from "lucide-react";
import { Page } from "@/components/page-shell";
import { Badge, Button, Card, EmptyState, ErrorState, Skeleton, Textarea, Toggle } from "@/components/ui";
import { TeamBuilder } from "@/components/team-builder";
import { IdeaBoard } from "@/components/idea-board";
import { CountUp } from "@/components/motion";
import { useSocket, useToast } from "@/components/providers";
import { api } from "@/lib/api";
import { fetcher } from "@/lib/fetcher";
import { buttonStyles } from "@/lib/button-styles";

function formatRange(start: string, end: string) {
  const o: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };
  return `${new Date(start).toLocaleString(undefined, o)} – ${new Date(end).toLocaleString(undefined, o)}`;
}

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { push } = useToast();
  const { socket } = useSocket();
  const { data, error, mutate } = useSWR(`/api/events/${id}`, fetcher, { keepPreviousData: false });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [noteSaved, setNoteSaved] = useState(true);

  useEffect(() => {
    if (data?.event) setNote(data.event.note ?? "");
  }, [data?.event?.note]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!socket) return;
    const refresh = () => mutate();
    socket.on("team:update", refresh);
    socket.on("request:update", refresh);
    return () => {
      socket.off("team:update", refresh);
      socket.off("request:update", refresh);
    };
  }, [socket, mutate]);

  if (error) {
    return (
      <Page size="lg">
        {(error as any).status === 404 ? <EmptyState icon={CalendarDays} title="Event not found" description="It may have been removed." /> : <ErrorState onRetry={() => mutate()} />}
      </Page>
    );
  }
  if (!data) {
    return (
      <Page size="lg">
        <Skeleton className="h-52 w-full rounded-xl" />
        <Skeleton className="mt-4 h-40 w-full rounded-xl" />
      </Page>
    );
  }

  const event = data.event;
  const joined: boolean = event.isJoined;
  const ended = new Date(event.endDate) < new Date();
  const onTeam = !!event.myTeamId;
  const iLead: boolean = !!event.iLead;

  async function act(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try {
      await fn();
      push(ok, "success");
      await mutate();
    } catch (e) {
      push(e instanceof Error ? e.message : "Something went wrong.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page size="lg">
      <Card className="relative space-y-5 overflow-hidden p-6 md:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-brand/[0.07] blur-3xl" />
        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand-text">{String(event.type).replace(/_/g, " ")}</p>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-ink md:text-4xl">{event.title}</h1>
            <p className="mt-2 text-sm text-ink-faint">Hosted by {event.organizer.name}</p>
          </div>
          {!ended &&
            (joined ? (
              <Button variant="secondary" loading={busy} onClick={() => act(() => api(`/api/events/${id}/join`, { method: "DELETE" }), "You left the event.")} className="shrink-0">
                <Check size={14} /> Going
              </Button>
            ) : (
              <Button loading={busy} onClick={() => act(() => api(`/api/events/${id}/join`, { method: "POST", body: { lookingForTeam: true } }), "You're in. Find your team below.")} className="shrink-0">
                Join event
              </Button>
            ))}
        </div>
        <p className="relative max-w-2xl text-[15px] leading-relaxed text-ink-muted">{event.description}</p>
        <div className="relative flex flex-wrap gap-2">
          <a href={`/api/events/${id}/calendar`} download className={buttonStyles({ variant: "secondary", size: "sm" })}>
            <CalendarPlus size={14} /> Add to calendar
          </a>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href).then(() => push("Link copied.", "success"));
            }}
          >
            <Link2 size={14} /> Copy link
          </Button>
        </div>
        <dl className="relative grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-ink/[0.03] p-3.5 ring-1 ring-ink/[0.05]">
            <dt className="mb-1 flex items-center gap-1.5 text-xs text-ink-faint"><CalendarDays size={13} /> When</dt>
            <dd className="text-ink">{formatRange(event.startDate, event.endDate)}</dd>
          </div>
          <div className="rounded-xl bg-ink/[0.03] p-3.5 ring-1 ring-ink/[0.05]">
            <dt className="mb-1 flex items-center gap-1.5 text-xs text-ink-faint"><MapPin size={13} /> Where</dt>
            <dd className="text-ink">{event.isOnline ? "Online" : event.location ?? "To be announced"}</dd>
          </div>
          <div className="rounded-xl bg-ink/[0.03] p-3.5 ring-1 ring-ink/[0.05]">
            <dt className="mb-1 flex items-center gap-1.5 text-xs text-ink-faint"><Users size={13} /> Going</dt>
            <dd className="font-mono text-ink"><CountUp value={event._count.participants} /> · {event._count.teams} teams</dd>
          </div>
          <div className="rounded-xl bg-ink/[0.03] p-3.5 ring-1 ring-ink/[0.05]">
            <dt className="mb-1 text-xs text-ink-faint">Team size</dt>
            <dd className="text-ink">Up to {event.maxTeamSize}</dd>
          </div>
        </dl>
      </Card>

      {joined && !ended && !onTeam && (
        <Card className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-ink">I'm looking for a team</p>
              <p className="text-xs text-ink-muted">Leaders can see you in their recruit list and invite you.</p>
            </div>
            <Toggle
              label="Looking for a team"
              checked={event.lookingForTeam}
              onChange={(v) => act(() => api(`/api/events/${id}/join`, { method: "PATCH", body: { lookingForTeam: v } }), v ? "Visible to team leaders." : "Hidden from recruiting.")}
            />
          </div>
          {event.lookingForTeam && (
            <div className="space-y-2">
              <Textarea rows={2} maxLength={200} value={note} onChange={(e) => { setNote(e.target.value); setNoteSaved(false); }} placeholder="One line about what you want to build (optional)" />
              <Button size="sm" variant="secondary" disabled={noteSaved} onClick={() => act(async () => { await api(`/api/events/${id}/join`, { method: "PATCH", body: { note } }); setNoteSaved(true); }, "Note saved.")}>
                Save note
              </Button>
            </div>
          )}
        </Card>
      )}

      <div className="mt-8">
        {!joined && !ended ? (
          <EmptyState icon={Users} title="Join to unlock the Team Builder" description="See teams ranked by how well your skills fill their gaps, and people who'd complete yours." />
        ) : ended ? (
          <EmptyState icon={CalendarDays} title="This event has ended" description="Teams are archived read-only." />
        ) : (
          <TeamBuilder eventId={id} iLead={iLead} onChanged={() => mutate()} />
        )}
      </div>

      <IdeaBoard eventId={id} joined={joined} isOrganizer={!!event.isOrganizer} ended={ended} />

      <div className="mb-4 mt-12 flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold tracking-tight text-ink">All teams ({event.teams.length})</h2>
        {!ended && !onTeam && joined && (
          <Link href={`/teams?event=${id}`} className={buttonStyles({ variant: "secondary", size: "sm" })}>
            <Plus size={14} /> Create a team
          </Link>
        )}
      </div>
      <div className="stagger grid gap-2 sm:grid-cols-2">
        {event.teams.map((t: any, i: number) => (
          <Link key={t.id} href={`/teams/${t.id}`} style={{ ["--i" as any]: Math.min(i, 8) }} className="lift flex items-center justify-between spot rounded-xl bg-surface px-4 py-3.5 text-sm ring-1 ring-ink/[0.07]">
            <span className="truncate text-ink">{t.name}</span>
            <span className="text-xs text-ink-faint">{t.members.length}/{Math.min(t.maxMembers, event.maxTeamSize)}</span>
          </Link>
        ))}
      </div>
    </Page>
  );
}
