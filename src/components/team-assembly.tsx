"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { RoleChip } from "./ui";
import { FitRing } from "./motion";
import { roleTone } from "@/lib/constants";

const slots = [
  { role: "frontend", skills: "React · TypeScript", fit: 92 },
  { role: "backend", skills: "Node.js · PostgreSQL", fit: 88 },
  { role: "designer", skills: "Figma · UI/UX", fit: 81 },
  { role: "ml", skills: "Python · PyTorch", fit: 76 },
];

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
    <div className="overflow-hidden rounded-3xl bg-surface p-6 shadow-pop" aria-label="Illustration of a team filling its open roles">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand">Hackathon team</p>
          <p className="mt-1.5 font-display text-xl font-extrabold tracking-tight text-ink">Open roles</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-3xl font-semibold leading-none text-ink">
            {coverage}
            <span className="text-lg text-ink-faint">%</span>
          </p>
          <p className="mt-1 text-xs font-semibold text-ink-faint">covered</p>
        </div>
      </div>

      <div className="mt-4 flex gap-1.5">
        {slots.map((s, i) => (
          <span
            key={s.role}
            className={`h-2 flex-1 rounded-full transition-colors duration-500 ${i < shown ? roleTone(s.role).dot : "bg-line"}`}
          />
        ))}
      </div>

      <ul className="mt-5 space-y-2.5">
        {slots.map((s, i) => {
          const on = i < shown;
          return (
            <li
              key={s.role}
              className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 transition-colors ${
                on ? "bg-raised" : "border border-dashed border-line-strong"
              }`}
            >
              <RoleChip role={s.role} className="w-[92px] justify-center" />
              {on ? (
                <div key={`on-${filled > slots.length ? "x" : "y"}-${i}`} className="flex flex-1 animate-slot items-center gap-3">
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{s.skills}</p>
                  <FitRing value={s.fit} size={36} stroke={3} />
                  <Check size={16} className="text-emerald-600" />
                </div>
              ) : (
                <p className={`flex-1 text-sm font-semibold ${i === shown ? "text-brand-text" : "text-ink-faint"}`}>
                  {i === shown ? "Finding best fit…" : "Open"}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
