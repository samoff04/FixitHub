"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Avatar, Badge } from "./ui";
import { FitRing } from "./motion";

const slots = [
  { role: "Frontend", who: "Aarav Mehta", skills: "React · TypeScript", fit: 92 },
  { role: "Backend", who: "Diya Nair", skills: "Node.js · PostgreSQL", fit: 88 },
  { role: "Design", who: "Meera Iyer", skills: "Figma · UI/UX", fit: 81 },
  { role: "ML / AI", who: "Kabir Singh", skills: "Python · PyTorch", fit: 76 },
];

/** Product illustration: a team's open roles filling up as the best-fit people are matched. Loops, honors reduced motion. */
export function TeamAssembly() {
  const [filled, setFilled] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setFilled(slots.length);
      return;
    }
    const t = setInterval(() => setFilled((n) => (n >= slots.length + 2 ? 0 : n + 1)), 1300);
    return () => clearInterval(t);
  }, []);

  const shown = Math.min(filled, slots.length);
  const coverage = Math.round((shown / slots.length) * 100);

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-pop" aria-label="Illustration of a team filling its open roles">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-ink">Lumen</span>
          <Badge tone="brand">Campus Build Weekend</Badge>
        </div>
        <span className="font-mono text-xs text-ink-faint">{coverage}% covered</span>
      </div>
      <div className="h-0.5 w-full bg-line">
        <div className="h-full bg-emerald-400 transition-all duration-700 ease-out" style={{ width: `${coverage}%` }} />
      </div>
      <ul className="divide-y divide-line">
        {slots.map((s, i) => {
          const on = i < shown;
          return (
            <li key={s.role} className="flex items-center gap-4 px-5 py-4">
              <span className="w-20 text-xs font-medium uppercase tracking-wide text-ink-faint">{s.role}</span>
              {on ? (
                <div key={`on-${filled > slots.length ? "x" : "y"}-${i}`} className="flex flex-1 animate-slot items-center gap-3">
                  <Avatar name={s.who} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{s.who}</p>
                    <p className="truncate text-xs text-ink-faint">{s.skills}</p>
                  </div>
                  <FitRing value={s.fit} size={38} stroke={3} />
                  <Check size={16} className="text-emerald-400" />
                </div>
              ) : (
                <div className="flex flex-1 items-center gap-3">
                  <span className="h-8 w-8 rounded-full border border-dashed border-line-strong" />
                  <span className="text-sm text-ink-faint">{i === shown ? "Finding best fit…" : "Open slot"}</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
