import Link from "next/link";
import { Users } from "lucide-react";
import { Avatar, Badge, RoleChip } from "./ui";
import { FitRing, Meter } from "./motion";
import type { ApiTeam } from "@/types";

export function TeamCard({ team }: { team: ApiTeam }) {
  const cap = team.capacity ?? team.maxMembers;
  const full = team.members.length >= cap;
  const status = team.isMember ? "Your team" : team.myRequest ? "Requested" : !team.isOpen ? "Closed" : full ? "Full" : "Recruiting";
  const tone = team.isMember ? "brand" : status === "Recruiting" ? "success" : team.myRequest ? "warning" : "neutral";
  const coverage = team.coverage?.coverage;
  const gaps = team.coverage?.roleGaps ?? [];

  return (
    <Link href={`/teams/${team.id}`} className="spot group flex h-full flex-col gap-4 rounded-2xl bg-surface p-5 shadow-card ring-1 ring-ink/[0.07]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold tracking-tight text-ink">{team.name}</p>
          {team.event && <p className="mt-0.5 truncate text-xs text-ink-faint">{team.event.title}</p>}
        </div>
        {team.fit && !team.isMember ? <FitRing value={team.fit.score} size={44} label="Fit for you" /> : <Badge tone={tone as any}>{status}</Badge>}
      </div>

      <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-muted">{team.description}</p>

      {(team.lookingForRoles.length > 0 || (team.lookingForSkills?.length ?? 0) > 0) && (
        <div>
          <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-ink-faint">
            <span>Open slots</span>
            {typeof coverage === "number" && <span className="font-mono normal-case tracking-normal">{coverage}% covered</span>}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {team.lookingForRoles.slice(0, 3).map((role) => (
              <span key={role} className={gaps.includes(role) ? "rounded-full ring-1 ring-dashed ring-ink/20" : ""}>
                <RoleChip role={role} className={gaps.includes(role) ? "" : "opacity-60"} />
              </span>
            ))}
            {(team.lookingForSkills ?? []).slice(0, 2).map((s) => (
              <Badge key={s}>{s}</Badge>
            ))}
          </div>
        </div>
      )}

      {team.fit && !team.isMember && team.fit.reasons[0] && (
        <p className="flex items-start gap-2 text-xs text-emerald-700 dark:text-emerald-300">
          <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-signal" />
          {team.fit.reasons[0]}
        </p>
      )}
      {typeof coverage === "number" && <Meter value={coverage} tone="success" />}

      <div className="mt-auto flex items-center justify-between pt-1">
        <div className="flex -space-x-2">
          {team.members.slice(0, 4).map((m) => (
            <span key={m.id} className="rounded-full ring-2 ring-surface">
              <Avatar name={m.user.name} src={m.user.avatarUrl} size={28} />
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {team.fit && !team.isMember && <Badge tone={tone as any}>{status}</Badge>}
          <span className="flex items-center gap-1.5 font-mono text-xs text-ink-faint">
            <Users size={13} /> {team.members.length}/{cap}
          </span>
        </div>
      </div>
    </Link>
  );
}
