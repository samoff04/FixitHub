"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Check, X } from "lucide-react";
import { Avatar, Badge, Button, Card } from "./ui";
import { useToast } from "./providers";
import { api } from "@/lib/api";
import { keys } from "@/lib/keys";
import { timeAgo } from "@/lib/utils";

/** Team invites I can accept + applications to teams I lead. Renders nothing when empty (unless `always`). */
export function TeamRequestsPanel({ always = false }: { always?: boolean }) {
  const { data, mutate } = useSWR(keys.teamRequests);
  const { push } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const invites: any[] = data?.invites ?? [];
  const applications: any[] = data?.applications ?? [];
  const sent: any[] = data?.sent ?? [];
  if (!always && invites.length + applications.length === 0) return null;

  async function decide(id: string, action: "accept" | "decline" | "cancel", ok: string) {
    setBusy(id + action);
    try {
      await api(`/api/team-requests/${id}`, { method: "PATCH", body: { action } });
      push(ok, action === "accept" ? "success" : "info");
      await mutate();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not update the request.", "error");
    } finally {
      setBusy(null);
    }
  }

  const rows = [
    ...invites.map((r) => ({ r, type: "invite" as const })),
    ...applications.map((r) => ({ r, type: "application" as const })),
  ];

  return (
    <Card className="p-0">
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <h2 className="text-sm font-medium text-ink">Team requests</h2>
        <Badge tone="brand">{rows.length}</Badge>
      </div>
      {rows.length === 0 && <p className="px-5 py-6 text-sm text-ink-muted">Nothing waiting on you.</p>}
      <ul className="stagger divide-y divide-line">
        {rows.map(({ r, type }, i) => (
          <li key={r.id} style={{ ["--i" as any]: i }} className="flex items-center gap-3 px-5 py-3.5">
            {type === "application" ? <Avatar name={r.user.name} src={r.user.avatarUrl} size={36} /> : <Avatar name={r.team.name} size={36} />}
            <div className="min-w-0 flex-1">
              <Link href={`/teams/${r.team.id}`} className="block truncate text-sm font-medium text-ink hover:underline">
                {type === "application" ? `${r.user.name} → ${r.team.name}` : `Invite to ${r.team.name}`}
              </Link>
              <p className="truncate text-xs text-ink-faint">
                {r.team.event?.title ? `${r.team.event.title} · ` : ""}
                {r.team._count.members}/{r.team.maxMembers} members · {timeAgo(r.createdAt)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button size="sm" loading={busy === r.id + "accept"} onClick={() => decide(r.id, "accept", type === "invite" ? "You joined the team." : `${r.user.name} joined.`)}>
                <Check size={14} /> Accept
              </Button>
              <Button size="sm" variant="ghost" aria-label="Decline" disabled={busy === r.id + "decline"} onClick={() => decide(r.id, "decline", "Declined.")}>
                <X size={14} />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {always && sent.length > 0 && (
        <div className="border-t border-line px-5 py-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-faint">Your pending requests</p>
          {sent.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-1.5 text-sm">
              <Link href={`/teams/${r.team.id}`} className="truncate text-ink-muted hover:text-ink">{r.team.name}</Link>
              <Button size="sm" variant="ghost" loading={busy === r.id + "cancel"} onClick={() => decide(r.id, "cancel", "Request withdrawn.")}>Withdraw</Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
