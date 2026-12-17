"use client";

import { useCallback, useEffect, useState } from "react";
import { Laptop, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export type ThemeChoice = "light" | "dark" | "system";

const STORAGE_KEY = "fixithub-theme";

export const themeScript = `(function(){try{var t=localStorage.getItem("${STORAGE_KEY}")||"system";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

function resolve(choice: ThemeChoice) {
  if (choice === "system") return window.matchMedia("(prefers-color-scheme: dark)").matches;
  return choice === "dark";
}

function apply(choice: ThemeChoice, animate: boolean) {
  const root = document.documentElement;
  if (animate) {
    root.classList.add("theme-fade");
    window.setTimeout(() => root.classList.remove("theme-fade"), 320);
  }
  root.classList.toggle("dark", resolve(choice));
}

export function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice>("system");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) as ThemeChoice | null;
      if (stored === "light" || stored === "dark" || stored === "system") setChoice(stored);
    } catch {}
  }, []);

  useEffect(() => {
    if (choice !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system", false);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [choice]);

  useEffect(() => {
    const sync = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY) as ThemeChoice | null;
        if (stored) setChoice(stored);
      } catch {}
    };
    window.addEventListener("fixithub:theme", sync);
    return () => window.removeEventListener("fixithub:theme", sync);
  }, []);

  const update = useCallback((next: ThemeChoice) => {
    setChoice(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
    apply(next, true);
  }, []);

  return { choice, setChoice: update };
}

export function toggleTheme() {
  const next: ThemeChoice = document.documentElement.classList.contains("dark") ? "light" : "dark";
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {}
  apply(next, true);
  window.dispatchEvent(new Event("fixithub:theme"));
}

export function ThemeToggle({ className }: { className?: string }) {
  const { choice, setChoice } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = mounted && document.documentElement.classList.contains("dark");

  return (
    <button
      type="button"
      onClick={() => setChoice(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Light theme" : "Dark theme"}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-ink/[0.07] hover:text-ink",
        className
      )}
    >
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

const options: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Laptop },
];

export function ThemeSelector() {
  const { choice, setChoice } = useTheme();

  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-2">
      {options.map(({ value, label, icon: Icon }) => {
        const active = choice === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setChoice(value)}
            className={cn(
              "flex flex-col items-center gap-2 rounded-xl px-3 py-3.5 text-sm font-medium ring-1 ring-inset transition-colors",
              active ? "bg-brand-soft text-brand-text ring-brand" : "bg-surface text-ink-muted ring-line-strong hover:bg-raised"
            )}
          >
            <Icon size={18} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
