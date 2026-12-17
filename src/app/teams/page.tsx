"use client";

import { useState } from "react";
import useSWR from "swr";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Users } from "lucide-react";
import { Page } from "@/components/page-shell";
import {
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageHeader,
  SearchInput,
  Segmented,
  Select,
  Skeleton,
  Textarea,
} from "@/components/ui";
import { TeamCard } from "@/components/team-card";
import { useToast } from "@/components/providers";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { ROLE_OPTIONS } from "@/lib/constants";
import { keys } from "@/lib/keys";

function CreateTeamForm({ presetEvent, onClose }: { presetEvent: string; onClose: () => void }) {
  const router = useRouter();
  const { push } = useToast();
  const { data: eventsData } = useSWR(keys.events("", "", true));
  const prefill = useSearchParams();
  const [form, setForm] = useState({
    name: prefill.get("name")?.slice(0, 60) ?? "",
    description: prefill.get("desc")?.slice(0, 500) ?? "",
    maxMembers: "4",
    eventId: presetEvent,
  });
  const [roles, setRoles] = useState<string[]>(() =>
    (prefill.get("roles") ?? "").split(",").filter((r) => ROLE_OPTIONS.some((o) => o.value === r))
  );
  const [skillsText, setSkillsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (form.name.trim().length < 2) return setError("Give your team a name.");
    if (form.description.trim().length < 5) return setError("Describe what you're building (at least 5 characters).");

    setSaving(true);
    try {
      const res = await api("/api/teams", {
        method: "POST",
        body: {
          name: form.name.trim(),
          description: form.description.trim(),
          maxMembers: Number(form.maxMembers),
          lookingForRoles: roles,
          lookingForSkills: skillsText.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 10),
          eventId: form.eventId || null,
        },
      });
      push("Team created.", "success");
      router.push(`/teams/${res.team.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the team.");
      setSaving(false);
    }
  }

  return (
    <Card className="mb-8">
      <form onSubmit={submit} className="space-y-4">
        <h2 className="text-base font-medium text-ink">Create a team</h2>
        {error && (
          <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Team name" htmlFor="t-name">
            <Input id="t-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Max members" htmlFor="t-max">
            <Select id="t-max" value={form.maxMembers} onChange={(e) => setForm({ ...form, maxMembers: e.target.value })}>
              {[2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                <option key={n} value={n}>
                  {n} people
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="What are you building?" htmlFor="t-desc">
          <Textarea
            id="t-desc"
            rows={3}
            maxLength={1000}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
        <Field label="Event" htmlFor="t-event" hint="Optional. Link this team to an event.">
          <Select id="t-event" value={form.eventId} onChange={(e) => setForm({ ...form, eventId: e.target.value })}>
            <option value="">No event</option>
            {(eventsData?.events ?? []).map((ev: any) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </Select>
        </Field>
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink">Roles you're looking for</p>
          <div className="flex flex-wrap gap-2">
            {ROLE_OPTIONS.map((role) => (
              <Chip
                key={role.value}
                active={roles.includes(role.value)}
                onClick={() => setRoles((r) => (r.includes(role.value) ? r.filter((v) => v !== role.value) : [...r, role.value]))}
              >
                {role.label}
              </Chip>
            ))}
          </div>
        </div>
        <Field label="Skills you need" htmlFor="t-skills" hint="Comma separated, e.g. React, Python, Figma. Used to rank who fits best.">
          <Input id="t-skills" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="React, Python, Figma" />
        </Field>
        <div className="flex gap-2 pt-1">
          <Button type="submit" loading={saving}>
            Create team
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function TeamsPage() {
  const searchParams = useSearchParams();
  const presetEvent = searchParams.get("event") ?? "";
  const [creating, setCreating] = useState(!!presetEvent || searchParams.get("new") === "1");
  const [q, setQ] = useState("");
  const [view, setView] = useState<"all" | "open" | "mine">("all");
  const debounced = useDebounce(q.trim(), 300);

  const { data, error, isLoading, mutate } = useSWR(keys.teams(debounced, view === "open", view === "mine"));

  const teams: any[] = data?.teams ?? [];

  return (
    <Page>
      <PageHeader
        title="Teams"
        description="Join a team that needs your skills, or start your own."
        actions={
          !creating && (
            <Button onClick={() => setCreating(true)}>
              <Plus size={15} /> New team
            </Button>
          )
        }
      />

      {creating && <CreateTeamForm presetEvent={presetEvent} onClose={() => setCreating(false)} />}

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput
          className="flex-1"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search teams"
          aria-label="Search teams"
        />
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: "all", label: "All" },
            { value: "open", label: "Open" },
            { value: "mine", label: "My teams" },
          ]}
        />
      </div>

      {error ? (
        <ErrorState onRetry={() => mutate()} />
      ) : isLoading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : teams.length === 0 ? (
        <EmptyState
          icon={Users}
          title={view === "mine" ? "You're not on a team yet" : "No teams found"}
          description={
            view === "mine"
              ? "Join an open team or create one to get started."
              : "Be the first to create one, or try a different search."
          }
          action={
            !creating && (
              <Button variant="secondary" size="sm" onClick={() => setCreating(true)}>
                <Plus size={14} /> Create a team
              </Button>
            )
          }
        />
      ) : (
        <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((team, i) => (
            <div key={team.id} style={{ ["--i" as any]: Math.min(i, 8) }}><TeamCard team={team} /></div>
          ))}
        </div>
      )}
    </Page>
  );
}