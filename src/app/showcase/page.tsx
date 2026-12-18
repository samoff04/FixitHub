"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ChevronUp, ExternalLink, Github, Rocket } from "lucide-react";
import { Page } from "@/components/page-shell";
import { Avatar, Badge, Button, EmptyState, ErrorState, PageHeader, RowList, Skeleton } from "@/components/ui";
import { Tabs } from "@/components/motion";
import { useToast } from "@/components/providers";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

type Project = {
  id: string;
  title: string;
  summary: string;
  demoUrl: string | null;
  repoUrl: string | null;
  tags: string[];
  upvoteCount: number;
  upvoted: boolean;
  isMine: boolean;
  team: { id: string; name: string; event: { id: string; title: string } | null };
  members: { id: string; name: string; avatarUrl: string | null }[];
};

export default function ShowcasePage() {
  const [sort, setSort] = useState<"top" | "new">("top");
  const { push } = useToast();
  const { data, error, isLoading, mutate } = useSWR<{ projects: Project[] }>(`/api/showcase?sort=${sort}`);

  async function toggle(p: Project) {
    // Optimistic count change, then reconcile.
    mutate(
      async () => {
        try {
          await api(`/api/projects/${p.id}/upvote`, { method: p.upvoted ? "DELETE" : "POST" });
        } catch (err) {
          push(err instanceof Error ? err.message : "Could not update your upvote.", "error");
        }
        return (await fetch(`/api/showcase?sort=${sort}`)).json();
      },
      {
        optimisticData: {
          projects: (data?.projects ?? []).map((x) =>
            x.id === p.id ? { ...x, upvoted: !x.upvoted, upvoteCount: x.upvoteCount + (x.upvoted ? -1 : 1) } : x
          ),
        },
        revalidate: false,
      }
    );
  }

  return (
    <Page size="lg">
      <PageHeader title="Showcase" description="What teams on FixitHub have built. Upvote the ones you like." />
      <div className="mb-4">
        <Tabs
          value={sort}
          onChange={setSort}
          tabs={[
            { value: "top", label: "Top" },
            { value: "new", label: "Newest" },
          ]}
        />
      </div>

      {error ? (
        <ErrorState onRetry={() => mutate()} />
      ) : isLoading && !data ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : !data?.projects.length ? (
        <EmptyState icon={Rocket} title="No projects yet" description="Team leaders can publish their project from the team page, under Showcase." />
      ) : (
        <RowList>
          {data.projects.map((p) => (
            <article key={p.id} className="flex gap-4 px-4 py-4">
              <button
                type="button"
                aria-pressed={p.upvoted}
                aria-label={`${p.upvoted ? "Remove upvote from" : "Upvote"} ${p.title}`}
                disabled={p.isMine}
                title={p.isMine ? "You can't upvote your own team's project" : undefined}
                onClick={() => toggle(p)}
                className={cn(
                  "flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-lg border text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                  p.upvoted ? "border-brand bg-brand-soft text-brand-text" : "border-line text-ink-muted hover:border-line-strong hover:text-ink"
                )}
              >
                <ChevronUp size={16} />
                <span className="tabular-nums">{p.upvoteCount}</span>
              </button>
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-semibold text-ink">{p.title}</h2>
                <p className="mt-0.5 text-xs text-ink-faint">
                  <Link href={`/teams/${p.team.id}`} className="hover:underline">{p.team.name}</Link>
                  {p.team.event ? (
                    <>
                      {" · "}
                      <Link href={`/events/${p.team.event.id}`} className="hover:underline">{p.team.event.title}</Link>
                    </>
                  ) : null}
                </p>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-muted">{p.summary}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="flex -space-x-1.5">
                    {p.members.slice(0, 5).map((m) => (
                      <Link key={m.id} href={`/profile/${m.id}`} aria-label={m.name} className="rounded-full ring-2 ring-surface">
                        <Avatar name={m.name} src={m.avatarUrl} size={22} />
                      </Link>
                    ))}
                  </div>
                  {p.tags.map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                  <span className="ml-auto flex items-center gap-3 text-sm">
                    {p.demoUrl && (
                      <a href={p.demoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-text hover:underline">
                        <ExternalLink size={13} /> Demo
                      </a>
                    )}
                    {p.repoUrl && (
                      <a href={p.repoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-text hover:underline">
                        <Github size={13} /> Code
                      </a>
                    )}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </RowList>
      )}
    </Page>
  );
}
