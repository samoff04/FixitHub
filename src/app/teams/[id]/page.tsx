"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Award, Check, LogOut, MessageSquare, Send, UserMinus, Users, X } from "lucide-react";
import { Page } from "@/components/page-shell";
import { Avatar, Badge, Button, Card, RoleChip, EmptyState, ErrorState, RowList, Skeleton, Textarea } from "@/components/ui";
import { CandidateCard, InviteButton } from "@/components/candidate-card";
import { EndorsePanel } from "@/components/endorsements";
import { TaskBoard } from "@/components/task-board";
import { ProjectPanel } from "@/components/project-panel";
import { TeamInsights } from "@/components/team-insights";
import { FitRing, Meter, Reasons, Tabs } from "@/components/motion";
import { useConfirm, useSocket, useToast } from "@/components/providers";
import { api } from "@/lib/api";
import { fetcher } from "@/lib/fetcher";
import { roleLabel } from "@/lib/constants";

export default function TeamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const meId = (session?.user as any)?.id as string | undefined;
  const { socket } = useSocket();
  const { push } = useToast();
  const confirm = useConfirm();

  const { data, error, mutate } = useSWR(`/api/teams/${id}`, fetcher, { keepPreviousData: false });
  const team = data?.team;
  const isLeader = !!team?.isLeader;
  const { data: reqs, mutate: mutateReqs } = useSWR(isLeader ? `/api/teams/${id}/requests` : null, fetcher);
  const { data: recs, mutate: mutateRecs } = useSWR(isLeader ? `/api/teams/${id}/recommendations` : null, fetcher);

  const { data: endorsed, mutate: mutateEndorsed } = useSWR<{ given: Record<string, string[]> }>(team?.isMember ? `/api/teams/${id}/endorsements` : null, fetcher);
  const [endorsing, setEndorsing] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"members" | "applications" | "recruit" | "board" | "showcase">("members");

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "board" || t === "showcase") setTab(t);
  }, []);

  useEffect(() => {
    if (!socket) return;
    const refresh = (p: { teamId: string }) => {
      if (p.teamId === id) {
        mutate();
        mutateReqs();
        mutateRecs();
      }
    };
    socket.on("team:update", refresh);
    socket.on("request:update", refresh);
    return () => {
      socket.off("team:update", refresh);
      socket.off("request:update", refresh);
    };
  }, [socket, id, mutate, mutateReqs, mutateRecs]);

  if (error) {
    return (
      <Page size="lg">
        {(error as any).status === 404 ? (
          <EmptyState icon={Users} title="Team not found" description="It may have been deleted." />
        ) : (
          <ErrorState onRetry={() => mutate()} />
        )}
      </Page>
    );
  }
  if (!team) {
    return (
      <Page size="lg">
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="mt-4 h-40 w-full rounded-xl" />
      </Page>
    );
  }

  const isMember: boolean = team.isMember;
  const view = tab === "board" && !isMember ? "members" : tab;
  const cap: number = team.capacity ?? team.maxMembers;
  const full: boolean = team.isFull;
  const applications: any[] = reqs?.applications ?? [];
  const invites: any[] = reqs?.invites ?? [];

  async function run(key: string, action: () => Promise<unknown>, success?: string) {
    setBusy(key);
    try {
      await action();
      if (success) push(success, "success");
      await Promise.all([mutate(), mutateReqs(), mutateRecs()]);
    } catch (e) {
      push(e instanceof Error ? e.message : "Something went wrong.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function openChat() {
    setBusy("chat");
    try {
      const res = await api("/api/conversations", { method: "POST", body: { teamId: id } });
      router.push(`/messages?c=${res.conversation.id}`);
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not open team chat.", "error");
      setBusy(null);
    }
  }

  async function deleteTeam() {
    const ok = await confirm({
      title: `Delete ${team.name}?`,
      description: "Members are removed and the team chat is deleted. This can't be undone.",
      confirmLabel: "Delete team",
    });
    if (!ok) return;
    setBusy("delete");
    try {
      await api(`/api/teams/${id}`, { method: "DELETE" });
      push("Team deleted.", "info");
      router.push("/teams");
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not delete the team.", "error");
      setBusy(null);
    }
  }

  const apply = () =>
    run("apply", () => api(`/api/teams/${id}/requests`, { method: "POST", body: { message: message.trim() || undefined } }), "Request sent. The leader will review it.");
  const cancelMine = () => run("cancel", () => api(`/api/team-requests/${team.myRequest.id}`, { method: "PATCH", body: { action: "cancel" } }), "Request withdrawn.");
  const decide = (rid: string, action: "accept" | "decline", name: string) =>
    run(`${action}-${rid}`, () => api(`/api/team-requests/${rid}`, { method: "PATCH", body: { action } }), action === "accept" ? `${name} joined the team.` : "Request declined.");
  const invite = (userId: string) => run(`invite-${userId}`, () => api(`/api/teams/${id}/requests`, { method: "POST", body: { userId } }), "Invite sent.");

  const cov = team.coverage;

  return (
    <Page size="lg">
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <Card className="space-y-4 p-6 md:p-7">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-ink">{team.name}</h1>
                {team.event && (
                  <Link href={`/events/${team.event.id}`} className="mt-1 inline-block text-sm text-brand-text hover:underline">
                    {team.event.title}
                  </Link>
                )}
              </div>
              <Badge tone={team.isOpen && !full ? "success" : "neutral"}>{!team.isOpen ? "Closed" : full ? "Full" : "Recruiting"}</Badge>
            </div>
            <p className="text-sm leading-relaxed text-ink-muted">{team.description}</p>

            <div className="flex flex-wrap gap-2 pt-1">
              {isMember ? (
                <>
                  <Button loading={busy === "chat"} onClick={openChat}>
                    <MessageSquare size={14} /> Team chat
                  </Button>
                  {!isLeader && (
                    <Button variant="secondary" loading={busy === "leave"} onClick={async () => { if (await confirm({ title: `Leave ${team.name}?`, description: "You will lose access to the team chat.", confirmLabel: "Leave team" })) run("leave", () => api(`/api/teams/${id}/members/${meId}`, { method: "DELETE" }), "You left the team."); }}>
                      <LogOut size={14} /> Leave
                    </Button>
                  )}
                </>
              ) : team.myRequest ? (
                <Button variant="secondary" loading={busy === "cancel"} onClick={cancelMine}>
                  <X size={14} /> {team.myRequest.kind === "INVITE" ? "Decline invite" : "Withdraw request"}
                </Button>
              ) : null}
            </div>

            {!isMember && team.myRequest?.kind === "INVITE" && (
              <div className="flex items-center gap-2 rounded-xl bg-brand-soft ring-1 ring-brand/25 p-3 text-sm text-brand-text">
                You've been invited to this team.
                <Button size="sm" className="ml-auto" loading={busy === `accept-${team.myRequest.id}`} onClick={() => decide(team.myRequest.id, "accept", "You")}>
                  <Check size={14} /> Accept
                </Button>
              </div>
            )}

            {!isMember && !team.myRequest && (
              <div className="space-y-2 rounded-xl bg-ink/[0.03] p-4 ring-1 ring-ink/[0.07]">
                {team.fit && (
                  <div className="flex gap-3">
                    <FitRing value={team.fit.score} size={48} label="Your fit" />
                    <div className="flex-1">
                      <p className="mb-1 text-[13px] font-medium text-ink">How you match this team</p>
                      <Reasons items={team.fit.reasons} max={4} />
                    </div>
                  </div>
                )}
                {team.isOpen && !full ? (
                  <>
                    <Textarea rows={2} maxLength={400} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Say why you'd be a good fit (optional)" />
                    <Button loading={busy === "apply"} onClick={apply}>
                      <Send size={14} /> Request to join
                    </Button>
                  </>
                ) : (
                  <p className="text-sm text-ink-muted">{full ? "This team is full." : "This team isn't accepting requests right now."}</p>
                )}
              </div>
            )}

            {isLeader && (
              <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                <Button variant="secondary" size="sm" loading={busy === "toggle"} onClick={() => run("toggle", () => api(`/api/teams/${id}`, { method: "PATCH", body: { isOpen: !team.isOpen } }), team.isOpen ? "Team closed to requests." : "Team reopened.")}>
                  {team.isOpen ? "Close recruiting" : "Reopen recruiting"}
                </Button>
                <Button variant="danger" size="sm" loading={busy === "delete"} onClick={deleteTeam}>
                  Delete team
                </Button>
              </div>
            )}
          </Card>

          <div>
            <Tabs
              value={view}
              onChange={setTab}
              tabs={[
                { value: "members", label: `Members ${team.members.length}/${cap}` },
                ...(isMember ? [{ value: "board" as const, label: "Board" }] : []),
                { value: "showcase" as const, label: "Showcase" },
                ...(isLeader
                  ? [
                      { value: "applications" as const, label: "Requests", count: applications.length },
                      { value: "recruit" as const, label: "Recruit" },
                    ]
                  : []),
              ]}
            />
            <div className="mt-4">
              {view === "members" && (
                <div className="rounded-xl border border-line bg-surface">
                  <ul className="divide-y divide-line">
                    {team.members.map((m: any, i: number) => (
                      <li key={m.id} style={{ ["--i" as any]: i }}>
                       <div className="flex items-center justify-between gap-3 px-5 py-3">
                        <Link href={`/profile/${m.user.id}`} className="flex min-w-0 items-center gap-3">
                          <Avatar name={m.user.name} src={m.user.avatarUrl} online={m.user.isOnline} size={34} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">{m.user.name}</p>
                            <p className="truncate text-xs text-ink-faint">
                              {m.role === "LEADER" ? "Leader" : "Member"}
                              {m.user.roles?.length ? ` · ${m.user.roles.map(roleLabel).join(", ")}` : ""}
                            </p>
                          </div>
                        </Link>
                        <div className="flex shrink-0 items-center gap-1">
                        {isMember && m.userId !== meId && (
                          <Button variant="ghost" size="sm" aria-label={`Endorse ${m.user.name}`} onClick={() => setEndorsing(endorsing === m.userId ? null : m.userId)}>
                            <Award size={15} className={endorsed?.given?.[m.userId]?.length ? "text-brand-text" : undefined} />
                          </Button>
                        )}
                        {isLeader && m.role !== "LEADER" && (
                          <Button variant="ghost" size="sm" aria-label={`Remove ${m.user.name}`} loading={busy === `remove-${m.userId}`} onClick={async () => { if (await confirm({ title: `Remove ${m.user.name}?`, description: "They will lose access to the team and its chat.", confirmLabel: "Remove" })) run(`remove-${m.userId}`, () => api(`/api/teams/${id}/members/${m.userId}`, { method: "DELETE" }), `${m.user.name} was removed.`); }}>
                            <UserMinus size={15} />
                          </Button>
                        )}
                        </div>
                       </div>
                       {endorsing === m.userId && (
                         <EndorsePanel
                           teamId={id}
                           toId={m.userId}
                           name={m.user.name}
                           current={endorsed?.given?.[m.userId] ?? []}
                           onSaved={() => {
                             setEndorsing(null);
                             mutateEndorsed();
                           }}
                         />
                       )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {view === "board" && isMember && <TaskBoard teamId={id} members={team.members} />}
              {view === "showcase" && <ProjectPanel teamId={id} isLeader={isLeader} />}

              {view === "applications" && isLeader && (
                <div className="space-y-3">
                  {applications.length === 0 && invites.length === 0 && (
                    <EmptyState icon={Users} title="No pending requests" description="When someone asks to join, you'll see them here ranked by how well they fit." />
                  )}
                  {applications.length > 0 && <RowList>{applications.map((r) => (
                    <CandidateCard
                      key={r.id}
                      person={{ ...r.user, fit: r.fit, note: r.message }}
                      action={
                        <div className="flex gap-1.5">
                          <Button size="sm" loading={busy === `accept-${r.id}`} onClick={() => decide(r.id, "accept", r.user.name)}>
                            <Check size={13} /> Accept
                          </Button>
                          <Button size="sm" variant="ghost" aria-label="Decline" disabled={busy === `decline-${r.id}`} onClick={() => decide(r.id, "decline", r.user.name)}>
                            <X size={14} />
                          </Button>
                        </div>
                      }
                    />
                  ))}</RowList>}
                  {invites.length > 0 && (
                    <>
                      <p className="pt-2 text-xs font-medium uppercase tracking-wide text-ink-faint">Invites sent</p>
                      <RowList>{invites.map((r) => (
                        <CandidateCard key={r.id} compact person={{ ...r.user, fit: r.fit }} action={<Button size="sm" variant="ghost" onClick={() => run(`cancel-${r.id}`, () => api(`/api/team-requests/${r.id}`, { method: "PATCH", body: { action: "cancel" } }), "Invite withdrawn.")}>Withdraw</Button>} />
                      ))}</RowList>
                    </>
                  )}
                </div>
              )}

              {view === "recruit" && isLeader && (
                <div className="space-y-3">
                  {!recs ? (
                    <Skeleton className="h-24 rounded-xl" />
                  ) : recs.candidates.length === 0 ? (
                    <EmptyState icon={Users} title="No candidates yet" description={team.eventId || team.event ? "Nobody registered for this event is looking for a team right now." : "No other profiles to suggest yet."} />
                  ) : (
                    <RowList>
                      {recs.candidates.map((c: any) => (
                        <CandidateCard key={c.id} person={c} action={<InviteButton pending={c.pending} loading={busy === `invite-${c.id}`} onClick={() => invite(c.id)} />} />
                      ))}
                    </RowList>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-8 lg:self-start">
          {isMember && <TeamInsights teamId={id} />}
          <Card className="space-y-4 p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-faint">Team coverage</p>
            {cov?.coverage === null || cov?.coverage === undefined ? (
              <p className="text-sm text-ink-muted">No roles or skills listed yet.</p>
            ) : (
              <>
                <div className="flex items-end justify-between">
                  <span className="font-display text-5xl font-semibold leading-none tracking-tight text-ink">{cov.coverage}<span className="text-2xl text-ink-faint">%</span></span>
                  <span className="text-xs text-ink-faint">of needs covered</span>
                </div>
                <Meter value={cov.coverage} tone="success" />
              </>
            )}
            <div className="space-y-2">
              {team.lookingForRoles.map((r: string) => {
                const gap = cov?.roleGaps.includes(r);
                return (
                  <div key={r} className="flex items-center justify-between text-sm">
                    <RoleChip role={r} />
                    <Badge tone={gap ? "warning" : "success"}>{gap ? "Open slot" : "Covered"}</Badge>
                  </div>
                );
              })}
              {(team.lookingForSkills ?? []).map((s: string) => {
                const gap = cov?.skillGaps.includes(s);
                return (
                  <div key={s} className="flex items-center justify-between text-sm">
                    <span className="text-ink-muted">{s}</span>
                    <Badge tone={gap ? "warning" : "success"}>{gap ? "Needed" : "Covered"}</Badge>
                  </div>
                );
              })}
            </div>
          </Card>
        </aside>
      </div>
    </Page>
  );
}
