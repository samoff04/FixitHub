import Link from "next/link";
import { Users } from "lucide-react";
import { Avatar, Badge } from "./ui";
import { FitRing, Meter } from "./motion";
import { roleLabel } from "@/lib/constants";
import type { ApiTeam } from "@/types";

export function TeamCard({ team }: { team: ApiTeam }) {
  const cap = team.capacity ?? team.maxMembers;
  const full = team.members.length >= cap;
  const status = team.isMember ? "Your team" : team.myRequest ? "Requested" : !team.isOpen ? "Closed" : full ? "Full" : "Open";
  const tone = team.isMember ? "brand" : status === "Open" ? "success" : team.myRequest ? "warning" : "neutral";
  const coverage = team.coverage?.coverage;

  return (
    <Link href={`/teams/${team.id}`} className="lift group flex h-full flex-col gap-3 rounded-xl border border-line bg-surface p-5 hover:border-line-strong">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{team.name}</p>
          {team.event && <p className="mt-0.5 truncate text-xs text-ink-faint">{team.event.title}</p>}
        </div>
        {team.fit && !team.isMember ? <FitRing value={team.fit.score} size={40} label="Fit for you" /> : <Badge tone={tone as any}>{status}</Badge>}
      </div>

      <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-muted">{team.description}</p>

      {(team.lookingForRoles.length > 0 || (team.lookingForSkills?.length ?? 0) > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-ink-faint">Needs</span>
          {team.lookingForRoles.slice(0, 3).map((role) => (
            <Badge key={role} tone={team.coverage?.roleGaps.includes(role) ? "brand" : "success"}>
              {roleLabel(role)}
            </Badge>
          ))}
          {(team.lookingForSkills ?? []).slice(0, 2).map((s) => (
            <Badge key={s}>{s}</Badge>
          ))}
        </div>
      )}

      {team.fit && !team.isMember && team.fit.reasons[0] && <p className="text-xs text-emerald-300/90">{team.fit.reasons[0]}</p>}
      {typeof coverage === "number" && <Meter value={coverage} tone="success" />}

      <div className="mt-auto flex items-center justify-between pt-2">
        <div className="flex -space-x-2">
          {team.members.slice(0, 4).map((m) => (
            <span key={m.id} className="rounded-full ring-2 ring-surface">
              <Avatar name={m.user.name} src={m.user.avatarUrl} size={26} />
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {team.fit && !team.isMember && <Badge tone={tone as any}>{status}</Badge>}
          <span className="flex items-center gap-1.5 text-xs text-ink-faint">
            <Users size={13} /> {team.members.length}/{cap}
          </span>
        </div>
      </div>
    </Link>
  );
}
