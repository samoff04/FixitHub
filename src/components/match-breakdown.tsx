import { cn } from "@/lib/utils";

export type MatchParts = { skills: number; roles: number; goals: number; availability: number };

const FACTORS: { key: keyof MatchParts; label: string; weight: number; hint: string; bar: string }[] = [
  { key: "skills", label: "Skills", weight: 35, hint: "Different strengths, plus a shared stack", bar: "bg-brand" },
  { key: "roles", label: "Roles", weight: 25, hint: "Covers a role you don't", bar: "bg-emerald-500 dark:bg-emerald-400" },
  { key: "goals", label: "Goals", weight: 20, hint: "Wants the same outcome", bar: "bg-amber-500 dark:bg-amber-400" },
  { key: "availability", label: "Availability", weight: 20, hint: "Free at the same times", bar: "bg-rose-500 dark:bg-rose-400" },
];

export function MatchBreakdown({
  score,
  parts,
  reasons = [],
  className,
}: {
  score: number;
  parts: MatchParts;
  reasons?: string[];
  className?: string;
}) {
  // The factor with the most points still on the table is the thing to improve.
  const room = FACTORS.map((f) => ({ f, lost: (100 - parts[f.key]) * (f.weight / 100) })).sort((a, b) => b.lost - a.lost)[0];

  return (
    <div className={cn("text-sm", className)}>
      <div className="mb-3 flex items-baseline justify-between">
        <p className="text-[13px] font-medium text-ink">How the {score} is calculated</p>
        <p className="text-xs text-ink-faint">weighted 35 / 25 / 20 / 20</p>
      </div>
      <ul className="space-y-3">
        {FACTORS.map(({ key, label, weight, hint, bar }) => {
          const value = parts[key];
          const points = Math.round((value * weight) / 100);
          return (
            <li key={key}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[13px] text-ink">{label}</span>
                <span className="font-mono text-xs tabular-nums text-ink-muted">
                  {points} <span className="text-ink-faint">/ {weight}</span>
                </span>
              </div>
              <div
                className="mt-1 h-1.5 overflow-hidden rounded-full bg-raised"
                role="meter"
                aria-label={`${label} ${points} of ${weight} points`}
                aria-valuenow={points}
                aria-valuemin={0}
                aria-valuemax={weight}
              >
                <div className={cn("h-full rounded-full", bar)} style={{ width: `${value}%` }} />
              </div>
              <p className="mt-1 text-[11.5px] text-ink-faint">{hint}</p>
            </li>
          );
        })}
      </ul>
      {reasons.length > 0 && (
        <ul className="mt-4 space-y-1 border-t border-line pt-3">
          {reasons.map((r) => (
            <li key={r} className="flex gap-2 text-[13px] text-ink-muted">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-signal" />
              {r}
            </li>
          ))}
        </ul>
      )}
      {room.lost >= 8 && (
        <p className="mt-3 rounded-lg bg-raised px-3 py-2 text-xs text-ink-muted">
          Most room to improve: <span className="font-medium text-ink">{room.f.label.toLowerCase()}</span> (up to {Math.round(room.lost)} more points).
        </p>
      )}
    </div>
  );
}
