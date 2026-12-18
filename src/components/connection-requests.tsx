"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR, { useSWRConfig } from "swr";
import { Check, X } from "lucide-react";
import { Avatar, Badge, Button, Card } from "./ui";
import { useSocket, useToast } from "./providers";
import { api } from "@/lib/api";
import { keys } from "@/lib/keys";
import { timeAgo } from "@/lib/utils";

export function ConnectionRequests() {
  const { data, mutate } = useSWR(keys.connections);
  const { mutate: mutateGlobal } = useSWRConfig();
  const { socket } = useSocket();
  const { push } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!socket) return;
    const onNotification = () => {
      mutate();
    };
    socket.on("notification:new", onNotification);
    return () => {
      socket.off("notification:new", onNotification);
    };
  }, [socket, mutate]);

  const incoming: any[] = data?.incoming ?? [];
  if (incoming.length === 0) return null;

  async function respond(id: string, action: "accept" | "decline", name: string) {
    setBusyId(id);
    try {
      await api(`/api/connections/${id}`, { method: "PATCH", body: { action } });
      push(action === "accept" ? `You're now connected with ${name}.` : "Request declined.", action === "accept" ? "success" : "info");
      await Promise.all([mutate(), mutateGlobal((key) => typeof key === "string" && /^\/api\/(profile|discover)/.test(key))]);
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not update the request.", "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="rounded-xl border border-line bg-surface h-fit min-w-0 overflow-hidden ">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="font-display text-[15px] font-semibold tracking-tight text-ink">Connection requests</h2>
        <Badge tone="brand">{incoming.length}</Badge>
      </div>
      <ul className="divide-y divide-line">
        {incoming.map((r) => (
          <li key={r.id} className="flex items-center gap-3 px-5 py-3.5">
            <Avatar name={r.sender.name} src={r.sender.avatarUrl} size={36} />
            <div className="min-w-0 flex-1">
              <Link href={`/profile/${r.sender.id}`} className="block truncate text-sm font-medium text-ink hover:underline">
                {r.sender.name}
              </Link>
              <p className="truncate text-xs text-ink-faint">
                {r.message ? `"${r.message}"` : `@${r.sender.username}`} · {timeAgo(r.createdAt)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button size="sm" loading={busyId === r.id} onClick={() => respond(r.id, "accept", r.sender.name)}>
                <Check size={14} /> Accept
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={busyId === r.id}
                aria-label={`Decline ${r.sender.name}`}
                onClick={() => respond(r.id, "decline", r.sender.name)}
              >
                <X size={14} />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}