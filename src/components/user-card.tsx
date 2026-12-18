"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Clock, UserPlus } from "lucide-react";
import { Avatar, Button, RoleChip } from "./ui";
import { FitRing } from "./motion";
import { MatchBreakdown } from "./match-breakdown";
import { useToast } from "./providers";
import { api } from "@/lib/api";
import { availabilityLabel, matchLabel } from "@/lib/constants";
import type { ApiUser } from "@/types";

export function UserCard({ user }: { user: ApiUser }) {
  const [status, setStatus] = useState(user.connectionStatus ?? "none");
  const [loading, setLoading] = useState(false);
  const [why, setWhy] = useState(false);
  const { push } = useToast();

  const match = typeof user.matchScore === "number" ? matchLabel(user.matchScore) : null;
  const skills = user.skills.slice(0, 4).map((s) => s.skill.name);
  const reason = user.matchReasons?.[0];

  async function connect() {
    setLoading(true);
    try {
      await api("/api/connections", { method: "POST", body: { receiverId: user.id } });
      setStatus("pending_sent");
      push(`Request sent to ${user.name}.`, "success");
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not send the request.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="transition-colors hover:bg-raised/50">
    <div className="flex items-center gap-4 px-4 py-4">
      <Link href={`/profile/${user.id}`} className="shrink-0" aria-label={`${user.name}'s profile`}>
        <Avatar name={user.name} src={user.avatarUrl} online={user.isOnline} size={42} />
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <Link href={`/profile/${user.id}`} className="truncate text-[14.5px] font-semibold text-ink hover:underline">
            {user.name}
          </Link>
          {user.roles.slice(0, 3).map((r: string) => (
            <RoleChip key={r} role={r} />
          ))}
          {user.availability?.length ? <span className="text-xs text-ink-faint">{availabilityLabel(user.availability[0])}</span> : null}
        </div>
        {skills.length > 0 && <p className="mt-1 truncate text-[13px] text-ink-muted">{skills.join(" · ")}</p>}
        {reason && (
          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-emerald-700 dark:text-emerald-300">
            <span className="h-1 w-1 shrink-0 rounded-full bg-signal" />
            {reason}
          </p>
        )}
      </div>

      {typeof user.matchScore === "number" && user.matchScore > 0 && (
        <button
          type="button"
          aria-expanded={why}
          aria-label={`Why ${user.matchScore}% match`}
          onClick={() => setWhy((v) => !v)}
          className="hidden shrink-0 items-center gap-1 rounded-lg p-1 text-ink-faint hover:bg-raised hover:text-ink sm:flex"
        >
          <FitRing value={user.matchScore} size={40} stroke={3.5} label={match?.label ?? "Match"} />
          <ChevronDown size={14} className={why ? "rotate-180 transition-transform" : "transition-transform"} />
        </button>
      )}

      <div className="shrink-0">
        {status === "connected" ? (
          <Button variant="secondary" size="sm" disabled>
            <Check size={14} /> Connected
          </Button>
        ) : status === "pending_received" ? (
          <Link href="/network">
            <Button variant="secondary" size="sm">Respond</Button>
          </Link>
        ) : status === "pending_sent" ? (
          <Button variant="secondary" size="sm" disabled>
            <Clock size={14} /> Sent
          </Button>
        ) : (
          <Button variant="accent" size="sm" loading={loading} onClick={connect}>
            <UserPlus size={14} /> Connect
          </Button>
        )}
      </div>
    </div>
    {why && user.matchParts && (
      <div className="border-t border-line bg-raised/40 px-4 py-4 sm:pl-[74px]">
        <MatchBreakdown score={user.matchScore ?? 0} parts={user.matchParts} reasons={user.matchReasons} className="max-w-md" />
      </div>
    )}
    </div>
  );
}
