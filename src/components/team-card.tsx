import Link from "next/link";
import { Users } from "lucide-react";
import { Avatar, Badge, RoleChip } from "./ui";
import { FitRing } from "./motion";
import { initials } from "@/lib/utils";
import type { ApiTeam } from "@/types";

const tiles = [
  "bg-[#E8F0FF] text-[#1D4ED8] dark:bg-[#2563EB]/25 dark:text-[#A8C3FF]",
  "bg-[#E3F6EC] text-[#047857] dark:bg-[#10B981]/25 dark:text-[#86EFC0]",
  "bg-[#FFF1D6] text-[#B45309] dark:bg-[#F59E0B]/25 dark:text-[#FCD34D]",
  "bg-[#FDE8F1] text-[#BE185D] dark:bg-[#EC4899]/25 dark:text-[#F9A8D4]",
  "bg-[#EFE8FF] text-[#6D28D9] dark:bg-[#8B5CF6]/25 dark:text-[#C4B0FF]",
];

function tileFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return tiles[h % tiles.length];
}

export function TeamCard({ team }: { team: ApiTeam }) {
  const cap = team.capacity ?? team.maxMembers;
  const full = team.members.length >= cap;
  const status = team.isMember ? "Your team" : team.myRequest ? "Requested" : !team.isOpen ? "Closed" : full ? "Full" : "Recruiting";
  const tone = team.isMember ? "brand" : status === "Recruiting" ? "success" : team.myRequest ? "warning" : "neutral";
  const gaps = team.coverage?.roleGaps ?? [];
  const open = team.lookingForRoles.filter((r) => gaps.includes(r)).slice(0, 3);

  return (
    <Link href={`/teams/${team.id}`} className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-raised/50">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${tileFor(team.name)}`}>{initials(team.name)}</span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <p className="truncate text-[14.5px] font-semibold text-ink">{team.name}</p>
          <Badge tone={tone as any}>{status}</Badge>
          {team.event && <span className="truncate text-xs text-ink-faint">{team.event.title}</span>}
        </div>
        <p className="mt-1 line-clamp-1 text-[13px] text-ink-muted">{team.description}</p>
        {open.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-ink-faint">Needs</span>
            {open.map((role) => (
              <RoleChip key={role} role={role} />
            ))}
          </div>
        )}
      </div>

      <div className="hidden shrink-0 items-center gap-4 sm:flex">
        <div className="flex -space-x-2">
          {team.members.slice(0, 3).map((m) => (
            <span key={m.id} className="rounded-full ring-2 ring-surface">
              <Avatar name={m.user.name} src={m.user.avatarUrl} size={26} />
            </span>
          ))}
        </div>
        <span className="flex w-10 items-center gap-1 font-mono text-xs text-ink-faint">
          <Users size={12} /> {team.members.length}/{cap}
        </span>
        {team.fit && !team.isMember ? <FitRing value={team.fit.score} size={40} stroke={3.5} label="Fit for you" /> : <span className="w-10" />}
      </div>
    </Link>
  );
}
