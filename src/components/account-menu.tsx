"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import useSWR from "swr";
import { LogOut, Settings, User, Users } from "lucide-react";
import { Avatar } from "./ui";
import { keys } from "@/lib/keys";
import { cn } from "@/lib/utils";

const itemClass =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-ink-muted transition-colors hover:bg-ink/[0.07] hover:text-ink";

export function AccountMenu({ variant = "bar" }: { variant?: "bar" | "sidebar" }) {
  const { data: session } = useSession();
  const { data: me } = useSWR(session?.user ? keys.profile("me") : null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  if (!session?.user) return null;

  const user = session.user as any;
  const name: string = user.name ?? "Account";
  const photo: string | null = me?.user ? me.user.avatarUrl : user.image ?? null;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className={
          variant === "sidebar"
            ? cn("flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-raised", open && "bg-raised")
            : cn("ml-1 flex h-9 w-9 items-center justify-center rounded-full transition-shadow hover:ring-2 hover:ring-ink/15", open && "ring-2 ring-ink/15")
        }
      >
        <Avatar name={name} src={photo} size={variant === "sidebar" ? 30 : 28} />
        {variant === "sidebar" && (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-ink">{name}</span>
            <span className="block truncate text-[11px] text-ink-faint">{user.email}</span>
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className={cn("absolute z-50 w-64 animate-pop rounded-xl border border-line bg-surface p-1.5 shadow-pop", variant === "sidebar" ? "bottom-full left-0 mb-2" : "right-0 mt-3")}
        >
          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar name={name} src={photo} size={36} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{name}</p>
              <p className="truncate text-xs text-ink-faint">{user.email}</p>
            </div>
          </div>

          <div className="my-1 h-px bg-ink/[0.08]" />

          <Link href="/profile/me" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
            <User size={16} /> Your profile
          </Link>
          <Link href="/teams" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
            <Users size={16} /> Teams
          </Link>
          <Link href="/settings" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
            <Settings size={16} /> Settings
          </Link>

          <div className="my-1 h-px bg-ink/[0.08]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => signOut({ callbackUrl: "/" })}
            className={cn(itemClass, "hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300")}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}