"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { Search } from "lucide-react";
import { Page } from "@/components/page-shell";
import { Button, Chip, EmptyState, ErrorState, PageHeader, SearchInput, Skeleton } from "@/components/ui";
import { ConnectionRequests } from "@/components/connection-requests";
import { UserCard } from "@/components/user-card";
import { useDebounce } from "@/hooks/use-debounce";
import { AVAILABILITY_OPTIONS, GOAL_OPTIONS, ROLE_OPTIONS } from "@/lib/constants";
import { keys } from "@/lib/keys";

const PAGE_SIZE = 12;

export default function DiscoverPage() {
  const [q, setQ] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [goals, setGoals] = useState<string[]>([]);
  const [avail, setAvail] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const debounced = useDebounce(q.trim(), 300);

  useEffect(() => {
    setPage(1);
  }, [debounced]);

  const { data, error, isLoading, isValidating, mutate } = useSWR(keys.discover(debounced, roles, goals, page, avail));

  const activeFilters = roles.length + goals.length + avail.length + (debounced ? 1 : 0);
  const total: number = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function toggle(list: string[], setList: (value: string[]) => void, value: string) {
    setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
    setPage(1);
  }

  function clearFilters() {
    setQ("");
    setRoles([]);
    setGoals([]);
    setAvail([]);
    setPage(1);
  }

  return (
    <Page>
      <PageHeader
        title="Discover"
        description="People ranked by how well their skills, roles and goals fit yours."
      />

      <div className="mb-8">
        <ConnectionRequests />
      </div>

      <div className="space-y-4">
        <SearchInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name, username or bio"
          aria-label="Search people"
        />

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-14 text-xs text-ink-faint">Roles</span>
            {ROLE_OPTIONS.map((role) => (
              <Chip key={role.value} active={roles.includes(role.value)} onClick={() => toggle(roles, setRoles, role.value)}>
                {role.label}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-14 text-xs text-ink-faint">Goals</span>
            {GOAL_OPTIONS.map((goal) => (
              <Chip key={goal.value} active={goals.includes(goal.value)} onClick={() => toggle(goals, setGoals, goal.value)}>
                {goal.label}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-14 text-xs text-ink-faint">Free</span>
            {AVAILABILITY_OPTIONS.map((a) => (
              <Chip key={a.value} active={avail.includes(a.value)} onClick={() => toggle(avail, setAvail, a.value)}>
                {a.label}
              </Chip>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-4 mt-8 flex h-5 items-center justify-between text-sm">
        <p className="text-ink-muted">
          {data ? `${total} ${total === 1 ? "person" : "people"}` : ""}
          {isValidating && data ? <span className="ml-2 text-ink-faint">Updating…</span> : null}
        </p>
        {activeFilters > 0 && (
          <button type="button" onClick={clearFilters} className="text-brand-text hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {error ? (
        <ErrorState onRetry={() => mutate()} />
      ) : isLoading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : data?.users?.length === 0 ? (
        <EmptyState
          icon={Search}
          title={activeFilters > 0 ? "No one matches these filters" : "No other students yet"}
          description={
            activeFilters > 0
              ? "Try removing a filter or searching for something broader."
              : "People will show up here as they join FixitHub."
          }
          action={
            activeFilters > 0 ? (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data?.users?.map((u: any, i: number) => (
              <div key={u.id} style={{ ["--i" as any]: i }}><UserCard user={u} /></div>
            ))}
          </div>

          {pageCount > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-sm tabular-nums text-ink-muted">
                Page {page} of {pageCount}
              </span>
              <Button variant="secondary" size="sm" disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </Page>
  );
}