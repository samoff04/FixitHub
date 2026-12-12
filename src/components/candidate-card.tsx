"use client";

import Link from "next/link";
import { Send } from "lucide-react";
import { Avatar, Badge, Button } from "./ui";
import { FitRing, Reasons } from "./motion";
import { roleLabel } from "@/lib/constants";

/** A person ranked by fit, with the reasons shown. `action` is whatever the caller wants (Invite / Accept …). */
export function CandidateCard({
  person,
  action,
  compact,
}: {
  person: any;
  action?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div className="lift flex gap-3 rounded-xl border border-line bg-surface p-4 hover:border-line-strong">
      <FitRing value={person.fit?.score ?? 0} size={44} label="Fit" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/profile/${person.id}`} className="flex min-w-0 items-center gap-2">
            <Avatar name={person.name} src={person.avatarUrl} size={26} online={person.isOnline} />
            <span className="truncate text-sm font-medium text-ink hover:underline">{person.name}</span>
          </Link>
          {action}
        </div>
        {person.roles?.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {person.roles.slice(0, 3).map((r: string) => (
              <Badge key={r} tone="brand">{roleLabel(r)}</Badge>
            ))}
          </div>
        )}
        {person.note && <p className="text-xs italic text-ink-muted">“{person.note}”</p>}
        {!compact && <Reasons items={person.fit?.reasons ?? []} max={3} />}
      </div>
    </div>
  );
}

export function InviteButton({ pending, onClick, loading }: { pending?: string | null; onClick: () => void; loading?: boolean }) {
  if (pending === "INVITE") return <Badge tone="warning">Invited</Badge>;
  if (pending === "APPLICATION") return <Badge tone="success">Applied</Badge>;
  return (
    <Button size="sm" variant="secondary" loading={loading} onClick={onClick}>
      <Send size={13} /> Invite
    </Button>
  );
}
