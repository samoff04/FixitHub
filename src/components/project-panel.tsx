"use client";

import { useState } from "react";
import useSWR from "swr";
import { ExternalLink, Github, Rocket, Trash2 } from "lucide-react";
import { Badge, Button, EmptyState, Field, Input, Skeleton, Textarea } from "./ui";
import { useConfirm, useToast } from "./providers";
import { api } from "@/lib/api";
import { fetcher } from "@/lib/fetcher";

type Project = { id: string; title: string; summary: string; demoUrl: string | null; repoUrl: string | null; tags: string[] };

export function ProjectPanel({ teamId, isLeader }: { teamId: string; isLeader: boolean }) {
  const { push } = useToast();
  const confirm = useConfirm();
  const key = `/api/teams/${teamId}/project`;
  const { data, mutate } = useSWR<{ project: Project | null }>(key, fetcher);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ title: "", summary: "", demoUrl: "", repoUrl: "", tags: "" });
  const [saving, setSaving] = useState(false);

  if (!data) return <Skeleton className="h-32 rounded-xl" />;
  const project = data.project;

  function startEdit() {
    setForm({
      title: project?.title ?? "",
      summary: project?.summary ?? "",
      demoUrl: project?.demoUrl ?? "",
      repoUrl: project?.repoUrl ?? "",
      tags: project?.tags.join(", ") ?? "",
    });
    setEditing(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api(key, {
        method: "PUT",
        body: {
          title: form.title,
          summary: form.summary,
          demoUrl: form.demoUrl,
          repoUrl: form.repoUrl,
          tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 6),
        },
      });
      await mutate();
      setEditing(false);
      push("Project published to the showcase.", "success");
    } catch (err) {
      push(err instanceof Error ? err.message : "Could not save the project.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    const ok = await confirm({ title: "Remove from showcase?", description: "The project and its upvotes will be deleted. You can publish again later.", confirmLabel: "Remove" });
    if (!ok) return;
    try {
      await api(key, { method: "DELETE" });
      await mutate();
      push("Project removed.", "success");
    } catch (err) {
      push(err instanceof Error ? err.message : "Could not remove the project.", "error");
    }
  }

  if (editing && isLeader) {
    return (
      <form onSubmit={save} className="space-y-4 rounded-xl border border-line bg-surface p-5">
        <Field label="Project name" htmlFor="p-title">
          <Input id="p-title" value={form.title} maxLength={80} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label="What did you build?" htmlFor="p-sum" hint="20 to 800 characters. What it does and who it is for.">
          <Textarea id="p-sum" rows={4} maxLength={800} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Demo link" htmlFor="p-demo" hint="Optional. Must start with https://">
            <Input id="p-demo" value={form.demoUrl} onChange={(e) => setForm({ ...form, demoUrl: e.target.value })} placeholder="https://" />
          </Field>
          <Field label="Repository" htmlFor="p-repo" hint="Optional. Must start with https://">
            <Input id="p-repo" value={form.repoUrl} onChange={(e) => setForm({ ...form, repoUrl: e.target.value })} placeholder="https://github.com/..." />
          </Field>
        </div>
        <Field label="Tech tags" htmlFor="p-tags" hint="Comma separated, up to 6.">
          <Input id="p-tags" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="Next.js, PostgreSQL" />
        </Field>
        <div className="flex gap-2">
          <Button type="submit" loading={saving}>{project ? "Save changes" : "Publish"}</Button>
          <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
        </div>
      </form>
    );
  }

  if (!project) {
    return (
      <EmptyState
        icon={Rocket}
        title="Nothing published yet"
        description={isLeader ? "Share what the team built. It appears on the public Showcase and people can upvote it." : "The team leader can publish what you built to the Showcase."}
        action={isLeader ? <Button size="sm" onClick={startEdit}>Publish project</Button> : undefined}
      />
    );
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <h3 className="text-base font-semibold text-ink">{project.title}</h3>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-muted">{project.summary}</p>
      {project.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {project.tags.map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {project.demoUrl && (
          <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-brand-text hover:underline">
            <ExternalLink size={14} /> Live demo
          </a>
        )}
        {project.repoUrl && (
          <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-brand-text hover:underline">
            <Github size={14} /> Code
          </a>
        )}
        {isLeader && (
          <div className="ml-auto flex gap-1">
            <Button variant="secondary" size="sm" onClick={startEdit}>Edit</Button>
            <Button variant="ghost" size="sm" aria-label="Remove project" onClick={remove}><Trash2 size={14} /></Button>
          </div>
        )}
      </div>
    </div>
  );
}
