"use client";

import useSWR from "swr";
import { CalendarClock, Sparkles } from "lucide-react";
import { Card, Skeleton } from "./ui";
import { FitRing, Meter } from "./motion";
import { formatWindow } from "@/lib/chemistry";

const labels: Record<string, string> = { roles: "Role balance", skills: "Skill breadth", goals: "Shared goals", schedule: "Shared time" };

export function TeamInsights({ teamId }: { teamId: string }) {
  const { data } = useSWR(`/api/teams/${teamId}/insights`);

  if (!data) return <Skeleton className="h-64 rounded-2xl" />;

  const chemistry = data.chemistry as null | { score: number; parts: Record<string, number | null>; insights: string[] };
  const windows = (data.windows ?? []) as { start: number; end: number }[];

  return (
    <Card className="space-y-5 p-5">
      <div className="flex items-center gap-2">
        <Sparkles size={14} className="text-brand-text" />
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-faint">Team chemistry</p>
      </div>

      {chemistry ? (
        <>
          <div className="flex items-center gap-4">
            <FitRing value={chemistry.score} size={64} stroke={5} label="Team chemistry" />
            <ul className="space-y-1 text-[13px] text-ink-muted">
              {chemistry.insights.map((line) => (
                <li key={line} className="flex gap-2">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2.5">
            {Object.entries(chemistry.parts).map(([key, value]) =>
              value === null ? null : (
                <div key={key}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink-muted">{labels[key]}</span>
                    <span className="font-mono text-ink-faint">{value}</span>
                  </div>
                  <Meter value={value} tone={value >= 65 ? "success" : "brand"} />
                </div>
              )
            )}
          </div>
        </>
      ) : (
        <p className="text-sm text-ink-muted">Chemistry appears once the team has two or more members.</p>
      )}

      <div className="border-t border-line pt-4">
        <div className="flex items-center gap-2">
          <CalendarClock size={14} className="text-brand-text" />
          <p className="text-[13px] font-medium text-ink">Best times to meet</p>
        </div>
        {windows.length > 0 ? (
          <ul className="mt-3 space-y-1.5">
            {windows.map((w) => (
              <li key={w.start} className="rounded-lg bg-raised px-3 py-2 text-[13px] text-ink">
                {formatWindow(w)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs leading-relaxed text-ink-faint">
            {data.considered < 2
              ? "Set a timezone and availability on your profile, and ask teammates to do the same, to see when everyone is free."
              : "No time when everyone is free yet. Try widening availability."}
          </p>
        )}
        {windows.length > 0 && <p className="mt-2 text-[11px] text-ink-faint">Shown in your local time. Based on {data.considered} of {data.members} members.</p>}
      </div>
    </Card>
  );
}
