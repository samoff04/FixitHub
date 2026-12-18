import Link from "next/link";
import { Check, MapPin, Users } from "lucide-react";
import { EventTypeTag } from "./ui";
import type { ApiEvent } from "@/types";

export function EventCard({ event }: { event: ApiEvent }) {
  const start = new Date(event.startDate);
  const seeking = (event as any).seekingCount as number | undefined;
  const joined = (event as any).isJoined as boolean | undefined;

  return (
    <Link href={`/events/${event.id}`} className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-raised/50">
      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-line bg-raised">
        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-text">{start.toLocaleString(undefined, { month: "short" })}</span>
        <span className="font-display text-lg font-semibold leading-none text-ink">{start.getDate()}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <p className="truncate text-[14.5px] font-semibold text-ink">{event.title}</p>
          <EventTypeTag type={event.type} />
        </div>
        <p className="mt-1 line-clamp-1 text-[13px] text-ink-muted">{event.description}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-faint">
          <span className="flex items-center gap-1.5">
            <MapPin size={12} /> {event.isOnline ? "Online" : event.location ?? "Location TBD"}
          </span>
          <span className="flex items-center gap-1.5">
            <Users size={12} /> {event._count?.participants ?? 0} going
          </span>
          {typeof seeking === "number" && seeking > 0 && (
            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" /> {seeking} need a team
            </span>
          )}
        </div>
      </div>

      {joined && (
        <span className="hidden shrink-0 items-center gap-1 rounded-md bg-brand-soft px-2 py-1 text-xs font-medium text-brand-text sm:flex">
          <Check size={12} /> Going
        </span>
      )}
    </Link>
  );
}
