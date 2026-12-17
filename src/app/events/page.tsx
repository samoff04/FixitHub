"use client";

import { useState } from "react";
import useSWR from "swr";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, Plus } from "lucide-react";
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
  Toggle,
} from "@/components/ui";
import { EventCard } from "@/components/event-card";
import { useToast } from "@/components/providers";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { EVENT_TYPES } from "@/lib/constants";
import { keys } from "@/lib/keys";

function CreateEventForm({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { push } = useToast();
  const [form, setForm] = useState({
    title: "",
    type: EVENT_TYPES[0],
    description: "",
    startDate: "",
    endDate: "",
    isOnline: true,
    location: "",
    maxTeamSize: "4",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (form.title.trim().length < 3) return setError("Give the event a title (at least 3 characters).");
    if (form.description.trim().length < 10) return setError("Add a short description (at least 10 characters).");
    if (!form.startDate || !form.endDate) return setError("Choose a start and end date.");
    if (new Date(form.endDate) <= new Date(form.startDate)) return setError("The end must be after the start.");

    setSaving(true);
    try {
      const res = await api("/api/events", {
        method: "POST",
        body: {
          title: form.title.trim(),
          type: form.type,
          description: form.description.trim(),
          startDate: new Date(form.startDate).toISOString(),
          endDate: new Date(form.endDate).toISOString(),
          isOnline: form.isOnline,
          location: form.isOnline ? undefined : form.location.trim() || undefined,
          maxTeamSize: Number(form.maxTeamSize),
          tags: [],
        },
      });
      push("Event created.", "success");
      router.push(`/events/${res.event.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the event.");
      setSaving(false);
    }
  }

  return (
    <Card className="mb-8">
      <form onSubmit={submit} className="space-y-4">
        <h2 className="text-base font-medium text-ink">Create an event</h2>
        {error && (
          <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="e-title">
            <Input id="e-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Type" htmlFor="e-type">
            <Select id="e-type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {EVENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Description" htmlFor="e-desc">
          <Textarea
            id="e-desc"
            rows={3}
            maxLength={2000}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Starts" htmlFor="e-start">
            <Input
              id="e-start"
              type="datetime-local"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </Field>
          <Field label="Ends" htmlFor="e-end">
            <Input
              id="e-end"
              type="datetime-local"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Team size limit" htmlFor="e-size">
            <Select id="e-size" value={form.maxTeamSize} onChange={(e) => setForm({ ...form, maxTeamSize: e.target.value })}>
              {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "person" : "people"}
                </option>
              ))}
            </Select>
          </Field>
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-ink">Format</p>
            <div className="flex h-10 items-center gap-3">
              <Toggle checked={form.isOnline} onChange={(v) => setForm({ ...form, isOnline: v })} label="Online event" />
              <span className="text-sm text-ink-muted">{form.isOnline ? "Online" : "In person"}</span>
            </div>
          </div>
        </div>
        {!form.isOnline && (
          <Field label="Location" htmlFor="e-loc">
            <Input id="e-loc" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </Field>
        )}
        <div className="flex gap-2 pt-1">
          <Button type="submit" loading={saving}>
            Create event
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function EventsPage() {
  const searchParams = useSearchParams();
  const [creating, setCreating] = useState(searchParams.get("new") === "1");
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [scope, setScope] = useState<"upcoming" | "all">("upcoming");
  const debounced = useDebounce(q.trim(), 300);

  const { data, error, isLoading, mutate } = useSWR(keys.events(debounced, type, scope === "upcoming"));
  const events: any[] = data?.events ?? [];

  return (
    <Page>
      <PageHeader
        title="Events"
        description="Hackathons, workshops and sprints you can join or host."
        actions={
          !creating && (
            <Button onClick={() => setCreating(true)}>
              <Plus size={15} /> New event
            </Button>
          )
        }
      />

      {creating && <CreateEventForm onClose={() => setCreating(false)} />}

      <div className="mb-6 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchInput
            className="flex-1"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search events"
            aria-label="Search events"
          />
          <Segmented
            value={scope}
            onChange={setScope}
            options={[
              { value: "upcoming", label: "Upcoming" },
              { value: "all", label: "All" },
            ]}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip active={type === ""} onClick={() => setType("")}>
            All types
          </Chip>
          {EVENT_TYPES.map((t) => (
            <Chip key={t} active={type === t} onClick={() => setType(type === t ? "" : t)}>
              {t}
            </Chip>
          ))}
        </div>
      </div>

      {error ? (
        <ErrorState onRetry={() => mutate()} />
      ) : isLoading && !data ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No events found"
          description="Try a different filter, or host an event of your own."
          action={
            !creating && (
              <Button variant="secondary" size="sm" onClick={() => setCreating(true)}>
                <Plus size={14} /> Create an event
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </Page>
  );
}