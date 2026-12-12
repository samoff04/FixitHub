"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Clock, UserPlus } from "lucide-react";
import { Avatar, Badge, Button } from "./ui";
import { FitRing, Reasons } from "./motion";
import { useToast } from "./providers";
import { api } from "@/lib/api";
import { availabilityLabel, matchLabel, roleLabel } from "@/lib/constants";
import type { ApiUser } from "@/types";

export function UserCard({ user }: { user: ApiUser }) {
  const [status, setStatus] = useState(user.connectionStatus ?? "none");
  const [loading, setLoading] = useState(false);
  const { push } = useToast();

  const match = typeof user.matchScore === "number" ? matchLabel(user.matchScore) : null;
  const visibleSkills = user.skills.slice(0, 4);
  const extraSkills = user.skills.length - visibleSkills.length;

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
    <div className="lift flex h-full flex-col gap-4 rounded-xl border border-line bg-surface p-5 hover:border-line-strong">
      <div className="flex items-start justify-between gap-3">
        <Link href={`/profile/${user.id}`} className="flex min-w-0 items-center gap-3">
          <Avatar name={user.name} src={user.avatarUrl} online={user.isOnline} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{user.name}</p>
            <p className="truncate text-xs text-ink-faint">@{user.username}</p>
          </div>
        </Link>
        {typeof user.matchScore === "number" && user.matchScore > 0 && <FitRing value={user.matchScore} size={40} label={match?.label ?? "Match"} />}
      </div>

      {user.bio ? (
        <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-muted">{user.bio}</p>
      ) : (
        <p className="text-[13px] text-ink-faint">No bio yet.</p>
      )}

      {user.roles.length > 0 && (
        <p className="text-xs text-ink-faint">
          {user.roles.map(roleLabel).join(" · ")}
          {user.availability?.length ? ` · ${user.availability.map(availabilityLabel).slice(0, 1).join("")}` : ""}
        </p>
      )}
      <Reasons items={user.matchReasons ?? []} max={2} />

      <div className="flex flex-wrap gap-1.5">
        {visibleSkills.map((s) => (
          <Badge key={s.id}>{s.skill.name}</Badge>
        ))}
        {extraSkills > 0 && <Badge>+{extraSkills}</Badge>}
      </div>

      <div className="mt-auto pt-1">
        {status === "connected" ? (
          <Button variant="secondary" size="sm" disabled className="w-full">
            <Check size={14} /> Connected
          </Button>
        ) : status === "pending_received" ? (
          <Link href="/network" className="block">
            <Button variant="secondary" size="sm" className="w-full">Respond in Network</Button>
          </Link>
        ) : status === "pending_sent" ? (
          <Button variant="secondary" size="sm" disabled className="w-full">
            <Clock size={14} /> Request sent
          </Button>
        ) : (
          <Button size="sm" className="w-full" loading={loading} onClick={connect}>
            <UserPlus size={14} /> Connect
          </Button>
        )}
      </div>
    </div>
  );
}