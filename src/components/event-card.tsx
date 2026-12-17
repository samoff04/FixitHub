import Link from "next/link";
import { Check, MapPin, Users } from "lucide-react";
import { Badge } from "./ui";
import type { ApiEvent } from "@/types";

export function EventCard({ event }: { event: ApiEvent }) {
  const start = new Date(event.startDate);
  const seeking = (event as any).seekingCount as number | undefined;

  return (
    <Link href={`/events/${event.id}`} className="spot flex h-full gap-4 rounded-2xl bg-surface p-5 shadow-card ring-1 ring-ink/[0.07]">
      <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-raised ring-1 ring-inset ring-ink/[0.09]">
        <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-brand-text">
          {start.toLocaleString(undefined, { month: "short" })}
        </span>
        <span className="font-display text-xl font-semibold leading-none text-ink">{start.getDate()}</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <p className="font-display text-[17px] font-semibold leading-snug tracking-tight text-ink">{event.title}</p>
          <Badge tone="brand" className="shrink-0">{event.type}</Badge>
        </div>
        <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-muted">{event.description}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-ink-faint">
          <span className="flex items-center gap-1.5">
            <MapPin size={13} /> {event.isOnline ? "Online" : event.location ?? "Location TBD"}
          </span>
          <span className="flex items-center gap-1.5">
            <Users size={13} /> {event._count?.participants ?? 0} going
          </span>
          {typeof seeking === "number" && seeking > 0 && (
            <span className="flex items-center gap-1.5 text-signal">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" /> {seeking} need a team
            </span>
          )}
          {(event as any).isJoined && (
            <span className="ml-auto flex items-center gap-1 text-brand-text"><Check size={13} /> Going</span>
          )}
        </div>
      </div>
    </Link>
  );
}
