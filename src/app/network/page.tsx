"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { useRouter } from "next/navigation";
import { MessageSquare, UserMinus, Users } from "lucide-react";
import { Page } from "@/components/page-shell";
import { Avatar, Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { ConnectionRequests } from "@/components/connection-requests";
import { TeamRequestsPanel } from "@/components/team-requests-panel";
import { Tabs } from "@/components/motion";
import { useConfirm, useToast } from "@/components/providers";
import { api } from "@/lib/api";
import { keys } from "@/lib/keys";
import { roleLabel } from "@/lib/constants";

export default function NetworkPage() {
  const router = useRouter();
  const { push } = useToast();
  const confirm = useConfirm();
  const { data, mutate } = useSWR(keys.connections);
  const [tab, setTab] = useState<"requests" | "connections" | "sent">("requests");
  const [busy, setBusy] = useState<string | null>(null);

  const connections: any[] = data?.connections ?? [];
  const outgoing: any[] = data?.outgoing ?? [];

  async function message(userId: string) {
    setBusy("m" + userId);
    try {
      const res = await api("/api/conversations", { method: "POST", body: { targetUserId: userId } });
      router.push(`/messages?c=${res.conversation.id}`);
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not open the chat.", "error");
      setBusy(null);
    }
  }

  async function remove(userId: string, name: string) {
    const ok = await confirm({
      title: `Remove ${name}?`,
      description: "You'll no longer be connected. You can send a new request later.",
      confirmLabel: "Remove connection",
    });
    if (!ok) return;
    setBusy("r" + userId);
    try {
      await api(`/api/connections/${userId}`, { method: "DELETE" });
      push("Connection removed.", "info");
      await mutate();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not remove the connection.", "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Page size="lg">
      <PageHeader title="Network" description="Requests, invites and the people you work with." />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "requests", label: "Requests", count: (data?.incoming?.length ?? 0) },
          { value: "connections", label: `Connections ${connections.length}` },
          { value: "sent", label: "Sent", count: outgoing.length },
        ]}
      />
      <div className="mt-6 space-y-4">
        {tab === "requests" && (
          <>
            <ConnectionRequests />
            <TeamRequestsPanel always />
            {(data?.incoming?.length ?? 0) === 0 && (
              <p className="text-sm text-ink-faint">Connection requests from other students show up here.</p>
            )}
          </>
        )}
        {tab === "connections" &&
          (connections.length === 0 ? (
            <EmptyState icon={Users} title="No connections yet" description="Find teammates in Discover and send a request." action={<Link href="/discover"><Button variant="secondary" size="sm">Go to Discover</Button></Link>} />
          ) : (
            <div className="rounded-xl border border-line bg-surface ">
              <ul className="stagger divide-y divide-line">
                {connections.map((u, i) => (
                  <li key={u.id} style={{ ["--i" as any]: Math.min(i, 10) }} className="flex items-center gap-3 px-5 py-3.5">
                    <Avatar name={u.name} src={u.avatarUrl} online={u.isOnline} size={38} />
                    <Link href={`/profile/${u.id}`} className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink hover:underline">{u.name}</p>
                      <p className="truncate text-xs text-ink-faint">{(u.roles ?? []).map(roleLabel).join(" · ") || `@${u.username}`}</p>
                    </Link>
                    <Button size="sm" variant="secondary" loading={busy === "m" + u.id} onClick={() => message(u.id)}>
                      <MessageSquare size={14} /> Message
                    </Button>
                    <Button size="sm" variant="ghost" aria-label={`Remove ${u.name}`} loading={busy === "r" + u.id} onClick={() => remove(u.id, u.name)}>
                      <UserMinus size={15} />
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        {tab === "sent" &&
          (outgoing.length === 0 ? (
            <EmptyState icon={Users} title="No pending requests" description="Requests you send will wait here until they respond." />
          ) : (
            <div className="rounded-xl border border-line bg-surface ">
              <ul className="divide-y divide-line">
                {outgoing.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-5 py-3.5">
                    <Avatar name={r.receiver.name} src={r.receiver.avatarUrl} size={36} />
                    <Link href={`/profile/${r.receiver.id}`} className="min-w-0 flex-1 truncate text-sm text-ink hover:underline">{r.receiver.name}</Link>
                    <Button size="sm" variant="ghost" loading={busy === r.id} onClick={async () => { setBusy(r.id); try { await api(`/api/connections/${r.id}`, { method: "DELETE" }); push("Request canceled.", "info"); await mutate(); } catch (e) { push(e instanceof Error ? e.message : "Failed.", "error"); } finally { setBusy(null); } }}>
                      Cancel
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </div>
    </Page>
  );
}
