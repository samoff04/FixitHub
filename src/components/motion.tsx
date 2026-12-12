"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Animated circular score. The stroke draws itself on mount. */
export function FitRing({
  value,
  size = 44,
  stroke = 4,
  label,
  className,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  className?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const off = circ * (1 - v / 100);
  const color = v >= 65 ? "#34d399" : v >= 40 ? "#818cf8" : "#687085";
  return (
    <div
      className={cn("relative shrink-0", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label ?? "Fit"} ${v} out of 100`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#232736" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          style={{ ["--ring-circ" as any]: circ, ["--ring-off" as any]: off, strokeDashoffset: off }}
          className="animate-ring"
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-mono font-semibold text-ink"
        style={{ fontSize: Math.max(10, size * 0.28) }}
      >
        <CountUp value={v} />
      </span>
    </div>
  );
}

/** Counts up from 0 once. Respects reduced motion. */
export function CountUp({ value, duration = 700 }: { value: number; duration?: number }) {
  const [n, setN] = useState(0);
  const raf = useRef<number>();
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setN(value);
      return;
    }
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [value, duration]);
  return <>{n}</>;
}

/** Thin horizontal meter that grows in. */
export function Meter({ value, tone = "brand", className }: { value: number; tone?: "brand" | "success"; className?: string }) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-line", className)}>
      <div
        className={cn("h-full origin-left animate-grow rounded-full", tone === "success" ? "bg-emerald-400" : "bg-brand")}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

/** Tab strip with a sliding underline. */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [bar, setBar] = useState({ left: 0, width: 0 });
  useEffect(() => {
    const el = refs.current[value];
    if (el) setBar({ left: el.offsetLeft, width: el.offsetWidth });
  }, [value, tabs.length]);

  return (
    <div role="tablist" className={cn("relative flex gap-1 border-b border-line", className)}>
      {tabs.map((t) => (
        <button
          key={t.value}
          ref={(el) => {
            refs.current[t.value] = el;
          }}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            "relative flex items-center gap-2 px-3 pb-2.5 pt-1 text-sm font-medium transition-colors",
            value === t.value ? "text-ink" : "text-ink-muted hover:text-ink"
          )}
        >
          {t.label}
          {typeof t.count === "number" && t.count > 0 && (
            <span className="rounded-full bg-brand-soft px-1.5 text-[11px] text-brand-text">{t.count}</span>
          )}
        </button>
      ))}
      <span
        aria-hidden="true"
        className="absolute -bottom-px h-0.5 rounded-full bg-brand transition-all duration-300 ease-out"
        style={{ left: bar.left, width: bar.width }}
      />
    </div>
  );
}

export function Reasons({ items, max = 3 }: { items: string[]; max?: number }) {
  if (!items.length) return null;
  return (
    <ul className="space-y-1">
      {items.slice(0, max).map((r) => (
        <li key={r} className="flex gap-2 text-xs text-ink-muted">
          <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-brand" />
          {r}
        </li>
      ))}
    </ul>
  );
}
