"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Sparkles, Users } from "lucide-react";
import { Badge, Button, Card, EmptyState, Skeleton, Textarea } from "./ui";
import { CandidateCard, InviteButton } from "./candidate-card";
import { Tabs } from "./motion";
import { TeamCard } from "./team-card";
import { useToast } from "./providers";
import { api } from "@/lib/api";
import { fetcher } from "@/lib/fetcher";
import { buttonStyles } from "@/lib/button-styles";

/**
 * Hackathon Team Builder: ranked teams that need me, ranked people who need a team,
 * and (for leaders) the best recruits for the gaps in their team.
 */
export function TeamBuilder({ eventId, iLead, onChanged }: { eventId: string; iLead: boolean; onChanged: () => void }) {
  const { push } = useToast();
  const { data, mutate } = useSWR(`/api/events/${eventId}/matchmaking`, fetcher);
  const [tab, setTab] = useState<"teams" | "people" | "recruits">(iLead ? "recruits" : "teams");
  const [busy, setBusy] = useState<string | null>(null);

  async function invite(teamId: string, userId: string) {
    setBusy(userId);
    try {
      await api(`/api/teams/${teamId}/requests`, { method: "POST", body: { userId } });
      push("Invite sent.", "success");
      await mutate();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not send the invite.", "error");
    } finally {
      setBusy(null);
    }
  }

  if (!data) return <Skeleton className="h-48 w-full rounded-xl" />;

  const myTeamId: string | null = data.myTeamId;
  const hasTeam = !!myTeamId;
  const tabs = [
    ...(data.iLead ? [{ value: "recruits" as const, label: "Best recruits", count: data.recruits.length }] : []),
    ...(!hasTeam ? [{ value: "teams" as const, label: "Teams for you", count: data.teams.length }] : []),
    { value: "people" as const, label: "People looking", count: data.people.length },
  ];
  const active = tabs.some((t) => t.value === tab) ? tab : tabs[0].value;

  return (
    <section aria-labelledby="builder-title">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles size={16} className="text-brand-text" />
        <h2 id="builder-title" className="text-base font-medium text-ink">Team Builder</h2>
        <Badge tone="brand">Matched to your skills</Badge>
      </div>
      <Tabs tabs={tabs} value={active} onChange={setTab} />
      <div className="mt-4">
        {active === "teams" && (
          data.teams.length === 0 ? (
            <EmptyState icon={Users} title="No teams to join yet" description="Be first — create a team and list what you need. Others will see how well they fit." action={<Link href={`/teams?event=${eventId}`} className={buttonStyles({ variant: "secondary", size: "sm" })}>Create a team</Link>} />
          ) : (
            <div className="stagger grid gap-4 sm:grid-cols-2">
              {data.teams.map((t: any, i: number) => (
                <div key={t.id} style={{ ["--i" as any]: Math.min(i, 8) }}><TeamCard team={t} /></div>
              ))}
            </div>
          )
        )}
        {active === "people" && (
          data.people.length === 0 ? (
            <EmptyState icon={Users} title="Nobody is looking right now" description="People appear here when they join the event and mark themselves as looking for a team." />
          ) : (
            <div className="stagger grid gap-3 sm:grid-cols-2">
              {data.people.map((p: any, i: number) => (
                <div key={p.id} style={{ ["--i" as any]: Math.min(i, 10) }}>
                  <CandidateCard person={p} action={data.iLead ? <InviteButton loading={busy === p.id} onClick={() => invite(myTeamId!, p.id)} /> : <Link href={`/profile/${p.id}`} className={buttonStyles({ variant: "ghost", size: "sm" })}>View</Link>} />
                </div>
              ))}
            </div>
          )
        )}
        {active === "recruits" && (
          data.recruits.length === 0 ? (
            <EmptyState icon={Users} title="No recruits available" description="Nobody else is looking for a team yet. Check back as more people register." />
          ) : (
            <div className="stagger grid gap-3 sm:grid-cols-2">
              {data.recruits.map((p: any, i: number) => (
                <div key={p.id} style={{ ["--i" as any]: Math.min(i, 10) }}>
                  <CandidateCard person={p} action={<InviteButton pending={p.pending} loading={busy === p.id} onClick={() => invite(myTeamId!, p.id)} />} />
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </section>
  );
}
