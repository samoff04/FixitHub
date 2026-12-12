"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { useSession } from "next-auth/react";
import { ShieldAlert } from "lucide-react";
import { Page } from "@/components/page-shell";
import { Badge, Button, Card, EmptyState, PageHeader, Segmented, Skeleton } from "@/components/ui";
import { useToast } from "@/components/providers";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/utils";

type Status = "OPEN" | "REVIEWING" | "RESOLVED" | "DISMISSED";
type Filter = "ACTIVE" | "RESOLVED" | "ALL";

const statusTone: Record<Status, "warning" | "brand" | "success" | "neutral"> = {
  OPEN: "warning",
  REVIEWING: "brand",
  RESOLVED: "success",
  DISMISSED: "neutral",
};

export default function AdminReportsPage() {
  const { data: session } = useSession();
  const { push } = useToast();
  const isAdmin = (session?.user as any)?.role === "ADMIN";
  const { data, mutate } = useSWR(isAdmin ? "/api/reports" : null);
  const [filter, setFilter] = useState<Filter>("ACTIVE");
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!isAdmin) {
    return (
      <Page size="md">
        <EmptyState icon={ShieldAlert} title="Admins only" description="You don't have access to this page." />
      </Page>
    );
  }

  const reports: any[] = (data?.reports ?? []).filter((r: any) => {
    if (filter === "ACTIVE") return r.status === "OPEN" || r.status === "REVIEWING";
    if (filter === "RESOLVED") return r.status === "RESOLVED" || r.status === "DISMISSED";
    return true;
  });

  async function updateStatus(id: string, status: Status) {
    setBusyId(id);
    try {
      await api(`/api/reports/${id}`, { method: "PATCH", body: { status } });
      await mutate();
      push("Report updated.", "success");
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not update the report.", "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Page size="lg">
      <PageHeader title="Moderation" description="Review reports submitted by members." />

      <div className="mb-4">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: "ACTIVE", label: "Needs review" },
            { value: "RESOLVED", label: "Closed" },
            { value: "ALL", label: "All" },
          ]}
        />
      </div>

      {!data ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <EmptyState icon={ShieldAlert} title="Nothing to review" description="New reports will appear here." />
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <Card key={r.id} className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm text-ink">
                  <Link href={`/profile/${r.reportedBy.id}`} className="font-medium hover:underline">
                    {r.reportedBy.name}
                  </Link>{" "}
                  <span className="text-ink-muted">reported</span>{" "}
                  <Link href={`/profile/${r.reportedUser.id}`} className="font-medium hover:underline">
                    {r.reportedUser.name}
                  </Link>
                </p>
                <Badge tone={statusTone[r.status as Status]}>{r.status.toLowerCase()}</Badge>
              </div>
              <p className="text-sm text-ink-muted">
                <span className="text-ink-faint">Reason:</span> {r.reason}
              </p>
              {r.details && <p className="rounded-lg border border-line bg-raised px-3 py-2 text-[13px] text-ink-muted">{r.details}</p>}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-ink-faint">{timeAgo(r.createdAt)}</p>
                <div className="flex gap-2">
                  {r.status === "OPEN" && (
                    <Button size="sm" variant="secondary" disabled={busyId === r.id} onClick={() => updateStatus(r.id, "REVIEWING")}>
                      Start review
                    </Button>
                  )}
                  {(r.status === "OPEN" || r.status === "REVIEWING") && (
                    <>
                      <Button size="sm" loading={busyId === r.id} onClick={() => updateStatus(r.id, "RESOLVED")}>
                        Resolve
                      </Button>
                      <Button size="sm" variant="ghost" disabled={busyId === r.id} onClick={() => updateStatus(r.id, "DISMISSED")}>
                        Dismiss
                      </Button>
                    </>
                  )}
                  {(r.status === "RESOLVED" || r.status === "DISMISSED") && (
                    <Button size="sm" variant="ghost" disabled={busyId === r.id} onClick={() => updateStatus(r.id, "OPEN")}>
                      Reopen
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}