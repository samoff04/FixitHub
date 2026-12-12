"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { LogOut, Settings, ShieldAlert, User, Users } from "lucide-react";
import { Avatar } from "./ui";
import { cn } from "@/lib/utils";

const itemClass =
  "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-ink-muted transition-colors hover:bg-raised hover:text-ink";

export function AccountMenu() {
  const { data: session } = useSession();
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
  const isAdmin = user.role === "ADMIN";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className={cn(
          "ml-1 flex h-9 w-9 items-center justify-center rounded-full transition-shadow hover:ring-2 hover:ring-line-strong",
          open && "ring-2 ring-line-strong"
        )}
      >
        <Avatar name={name} src={user.image} size={28} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-64 animate-pop rounded-xl border border-line bg-surface p-1.5 shadow-pop"
        >
          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar name={name} src={user.image} size={36} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{name}</p>
              <p className="truncate text-xs text-ink-faint">{user.email}</p>
            </div>
          </div>

          <div className="my-1 h-px bg-line" />

          <Link href="/profile/me" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
            <User size={16} /> Your profile
          </Link>
          <Link href="/teams" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
            <Users size={16} /> Teams
          </Link>
          <Link href="/settings" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
            <Settings size={16} /> Settings
          </Link>
          {isAdmin && (
            <Link href="/admin/reports" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
              <ShieldAlert size={16} /> Moderation
            </Link>
          )}

          <div className="my-1 h-px bg-line" />

          <button
            type="button"
            role="menuitem"
            onClick={() => signOut({ callbackUrl: "/" })}
            className={cn(itemClass, "hover:bg-rose-500/10 hover:text-rose-300")}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}