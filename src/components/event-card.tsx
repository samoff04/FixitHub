import Link from "next/link";
import { MapPin, Users } from "lucide-react";
import { Badge } from "./ui";
import type { ApiEvent } from "@/types";

export function EventCard({ event }: { event: ApiEvent }) {
  const start = new Date(event.startDate);

  return (
    <Link
      href={`/events/${event.id}`}
      className="flex h-full gap-4 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-line-strong"
    >
      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-line bg-raised">
        <span className="text-[10px] font-medium uppercase tracking-wide text-ink-faint">
          {start.toLocaleString(undefined, { month: "short" })}
        </span>
        <span className="text-base font-semibold leading-none text-ink">{start.getDate()}</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium text-ink">{event.title}</p>
          <Badge tone="brand" className="shrink-0">
            {event.type}
          </Badge>
        </div>
        <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-muted">{event.description}</p>
        <div className="mt-auto flex items-center gap-4 pt-1 text-xs text-ink-faint">
          <span className="flex items-center gap-1.5">
            <MapPin size={13} /> {event.isOnline ? "Online" : event.location ?? "Location TBD"}
          </span>
          <span className="flex items-center gap-1.5">
            <Users size={13} /> {event._count?.participants ?? 0} going
          </span>
        </div>
      </div>
    </Link>
  );
}