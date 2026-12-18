"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { Search } from "lucide-react";
import { Page } from "@/components/page-shell";
import { Button, EmptyState, ErrorState, FilterGroup, FilterRow, PageHeader, RowList, SearchInput, Skeleton } from "@/components/ui";
import { ConnectionRequests } from "@/components/connection-requests";
import { UserCard } from "@/components/user-card";
import { useDebounce } from "@/hooks/use-debounce";
import { AVAILABILITY_OPTIONS, GOAL_OPTIONS, ROLE_OPTIONS, roleTone } from "@/lib/constants";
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
      <PageHeader title="Discover" description="People ranked by how well their skills, roles and goals fit yours." />

      <div className="mb-8">
        <ConnectionRequests />
      </div>

      <div className="grid gap-8 lg:grid-cols-[210px_minmax(0,1fr)]">
        <aside className="space-y-6 lg:sticky lg:top-8 lg:self-start">
          <FilterGroup title="Role">
            {ROLE_OPTIONS.map((role) => (
              <FilterRow key={role.value} active={roles.includes(role.value)} dot={roleTone(role.value).dot} onClick={() => toggle(roles, setRoles, role.value)}>
                {role.label}
              </FilterRow>
            ))}
          </FilterGroup>
          <FilterGroup title="Goal">
            {GOAL_OPTIONS.map((goal) => (
              <FilterRow key={goal.value} active={goals.includes(goal.value)} onClick={() => toggle(goals, setGoals, goal.value)}>
                {goal.label}
              </FilterRow>
            ))}
          </FilterGroup>
          <FilterGroup title="Availability">
            {AVAILABILITY_OPTIONS.map((a) => (
              <FilterRow key={a.value} active={avail.includes(a.value)} onClick={() => toggle(avail, setAvail, a.value)}>
                {a.label}
              </FilterRow>
            ))}
          </FilterGroup>
        </aside>

        <div className="min-w-0">
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, username or bio" aria-label="Search people" />

          <div className="mb-3 mt-5 flex h-5 items-center justify-between text-sm">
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
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-[84px] rounded-xl" />
              ))}
            </div>
          ) : data?.users?.length === 0 ? (
            <EmptyState
              icon={Search}
              title={activeFilters > 0 ? "No one matches these filters" : "No other students yet"}
              description={activeFilters > 0 ? "Try removing a filter or searching for something broader." : "People will show up here as they join FixitHub."}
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
              <RowList>
                {data?.users?.map((u: any) => (
                  <UserCard key={u.id} user={u} />
                ))}
              </RowList>

              {pageCount > 1 && (
                <div className="mt-6 flex items-center justify-center gap-3">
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
        </div>
      </div>
    </Page>
  );
}
