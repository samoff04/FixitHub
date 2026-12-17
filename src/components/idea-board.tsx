"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Lightbulb, Plus, Trash2, Users } from "lucide-react";
import { Avatar, Button, Card, Chip, EmptyState, Field, Input, RoleChip, Skeleton, Textarea } from "./ui";
import { useSocket, useToast } from "./providers";
import { api } from "@/lib/api";
import { ROLE_OPTIONS } from "@/lib/constants";
import { buttonStyles } from "@/lib/button-styles";
import { cn } from "@/lib/utils";

type Idea = {
  id: string;
  title: string;
  pitch: string;
  neededRoles: string[];
  author: { id: string; name: string; avatarUrl: string | null };
  isMine: boolean;
  backed: boolean;
  backerCount: number;
  backers: { id: string; name: string; avatarUrl: string | null }[];
  backerRoles: string[];
};

function PitchForm({ eventId, onDone }: { eventId: string; onDone: () => void }) {
  const { push } = useToast();
  const [title, setTitle] = useState("");
  const [pitch, setPitch] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/api/events/${eventId}/ideas`, { method: "POST", body: { title, pitch, neededRoles: roles } });
      push("Idea posted.", "success");
      onDone();
    } catch (err) {
      push(err instanceof Error ? err.message : "Could not post your idea.", "error");
      setSaving(false);
    }
  }

  return (
    <Card className="mb-4">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Idea" htmlFor="idea-title">
          <Input id="idea-title" maxLength={80} placeholder="One line on what you want to build" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Pitch" htmlFor="idea-pitch" hint={`${pitch.length}/600`}>
          <Textarea id="idea-pitch" rows={3} maxLength={600} placeholder="Who is it for, and what would the demo show?" value={pitch} onChange={(e) => setPitch(e.target.value)} />
        </Field>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink">Roles you need</p>
          <div className="flex flex-wrap gap-2">
            {ROLE_OPTIONS.map((r) => (
              <Chip key={r.value} active={roles.includes(r.value)} onClick={() => setRoles((p) => (p.includes(r.value) ? p.filter((v) => v !== r.value) : [...p, r.value]))}>
                {r.label}
              </Chip>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="submit" loading={saving} disabled={title.trim().length < 3 || pitch.trim().length < 10}>
            Post idea
          </Button>
          <Button type="button" variant="ghost" onClick={onDone} disabled={saving}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function IdeaBoard({ eventId, joined, isOrganizer, ended }: { eventId: string; joined: boolean; isOrganizer: boolean; ended: boolean }) {
  const { push } = useToast();
  const { socket } = useSocket();
  const { data, mutate } = useSWR<{ ideas: Idea[] }>(`/api/events/${eventId}/ideas`);
  const [pitching, setPitching] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!socket) return;
    const refresh = (payload: { eventId?: string }) => {
      if (!payload?.eventId || payload.eventId === eventId) mutate();
    };
    socket.on("idea:update", refresh);
    return () => {
      socket.off("idea:update", refresh);
    };
  }, [socket, eventId, mutate]);

  async function act(key: string, fn: () => Promise<unknown>) {
    setBusy(key);
    try {
      await fn();
      await mutate();
    } catch (e) {
      push(e instanceof Error ? e.message : "Something went wrong.", "error");
    } finally {
      setBusy(null);
    }
  }

  const ideas = data?.ideas ?? [];

  return (
    <section className="mt-12">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Lightbulb size={16} className="text-brand-text" />
          <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Idea board</h2>
        </div>
        {joined && !ended && !pitching && (
          <Button variant="secondary" size="sm" onClick={() => setPitching(true)}>
            <Plus size={14} /> Pitch an idea
          </Button>
        )}
      </div>
      <p className="-mt-2 mb-4 max-w-xl text-[13px] text-ink-muted">Start from the idea, then find the team. Back the ones you&apos;d build, and the author can turn the most popular into a team.</p>

      {pitching && <PitchForm eventId={eventId} onDone={() => { setPitching(false); mutate(); }} />}

      {!data ? (
        <Skeleton className="h-32 rounded-2xl" />
      ) : ideas.length === 0 ? (
        <EmptyState icon={Lightbulb} title="No ideas yet" description={joined ? "Be the first to pitch something to build." : "Join the event to pitch or back ideas."} />
      ) : (
        <div className="stagger grid gap-3 md:grid-cols-2">
          {ideas.map((idea, i) => {
            const teamLink = `/teams?new=1&event=${eventId}&name=${encodeURIComponent(idea.title.slice(0, 60))}&desc=${encodeURIComponent(idea.pitch.slice(0, 500))}&roles=${idea.neededRoles.join(",")}`;
            return (
              <Card key={idea.id} style={{ ["--i" as any]: Math.min(i, 8) }} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-[17px] font-semibold leading-snug tracking-tight text-ink">{idea.title}</h3>
                  {(idea.isMine || isOrganizer) && (
                    <button
                      type="button"
                      aria-label="Remove idea"
                      disabled={busy === `del-${idea.id}`}
                      onClick={() => act(`del-${idea.id}`, () => api(`/api/ideas/${idea.id}`, { method: "DELETE" }))}
                      className="shrink-0 text-ink-faint transition-colors hover:text-rose-700 dark:hover:text-rose-300"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{idea.pitch}</p>

                {idea.neededRoles.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-ink-faint">Needs</span>
                    {idea.neededRoles.map((r) => (
                      <RoleChip key={r} role={r} />
                    ))}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="flex -space-x-2">
                      {idea.backers.slice(0, 4).map((b) => (
                        <span key={b.id} className="rounded-full ring-2 ring-surface">
                          <Avatar name={b.name} src={b.avatarUrl} size={24} />
                        </span>
                      ))}
                    </div>
                    <span className="truncate text-xs text-ink-faint">
                      {idea.backerCount > 0 ? `${idea.backerCount} would build this` : `by ${idea.author.name}`}
                    </span>
                  </div>

                  {idea.isMine ? (
                    !ended && (
                      <Link href={teamLink} className={buttonStyles({ size: "sm" })}>
                        <Users size={13} /> Start team
                      </Link>
                    )
                  ) : (
                    joined &&
                    !ended && (
                      <Button
                        size="sm"
                        variant={idea.backed ? "primary" : "secondary"}
                        className={cn(idea.backed && "pointer-events-auto")}
                        loading={busy === `back-${idea.id}`}
                        onClick={() => act(`back-${idea.id}`, () => api(`/api/ideas/${idea.id}/back`, { method: idea.backed ? "DELETE" : "POST" }))}
                      >
                        {idea.backed ? "Backed" : "I'd build this"}
                      </Button>
                    )
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
