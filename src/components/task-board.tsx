"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { ArrowLeft, ArrowRight, Plus, Trash2 } from "lucide-react";
import { Avatar, Button, Input, Select, Skeleton } from "./ui";
import { useSocket, useToast } from "./providers";
import { api } from "@/lib/api";
import { fetcher } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

type Status = "TODO" | "DOING" | "DONE";
type Task = {
  id: string;
  title: string;
  status: Status;
  assigneeId: string | null;
  assignee: { id: string; name: string; avatarUrl: string | null } | null;
};
type Member = { userId: string; user: { id: string; name: string } };

const COLUMNS: { status: Status; label: string; dot: string }[] = [
  { status: "TODO", label: "To do", dot: "bg-ink-faint" },
  { status: "DOING", label: "In progress", dot: "bg-amber-500" },
  { status: "DONE", label: "Done", dot: "bg-signal" },
];

export function TaskBoard({ teamId, members }: { teamId: string; members: Member[] }) {
  const { push } = useToast();
  const { socket } = useSocket();
  const key = `/api/teams/${teamId}/tasks`;
  const { data, error, mutate } = useSWR<{ tasks: Task[] }>(key, fetcher);
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!socket) return;
    const refresh = (p: { teamId: string }) => p.teamId === teamId && mutate();
    socket.on("task:update", refresh);
    return () => {
      socket.off("task:update", refresh);
    };
  }, [socket, teamId, mutate]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2) return;
    setAdding(true);
    try {
      await api(key, { method: "POST", body: { title, assigneeId: assignee || null } });
      setTitle("");
      await mutate();
    } catch (err) {
      push(err instanceof Error ? err.message : "Could not add the task.", "error");
    } finally {
      setAdding(false);
    }
  }

  async function patch(task: Task, body: Record<string, unknown>) {
    // Optimistic: the card moves immediately, then we reconcile with the server.
    const next = (data?.tasks ?? []).map((t) => (t.id === task.id ? { ...t, ...body } : t)) as Task[];
    mutate(
      async () => {
        try {
          await api(`/api/tasks/${task.id}`, { method: "PATCH", body });
        } catch (err) {
          push(err instanceof Error ? err.message : "Could not update the task.", "error");
        }
        return fetcher(key) as Promise<{ tasks: Task[] }>;
      },
      { optimisticData: { tasks: next }, revalidate: false, rollbackOnError: true }
    );
  }

  async function remove(task: Task) {
    try {
      await api(`/api/tasks/${task.id}`, { method: "DELETE" });
      await mutate();
    } catch (err) {
      push(err instanceof Error ? err.message : "Could not delete the task.", "error");
    }
  }

  if (error) return <p className="text-sm text-ink-muted">Could not load the board.</p>;
  if (!data) return <Skeleton className="h-48 rounded-xl" />;

  const order: Status[] = ["TODO", "DOING", "DONE"];

  return (
    <div>
      <form onSubmit={add} className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task" maxLength={120} aria-label="Task title" className="h-10 sm:flex-1" />
        <Select value={assignee} onChange={(e) => setAssignee(e.target.value)} aria-label="Assignee" className="h-10 sm:w-44">
          <option value="">Unassigned</option>
          {members.map((m) => (
            <option key={m.userId} value={m.userId}>
              {m.user.name}
            </option>
          ))}
        </Select>
        <Button type="submit" loading={adding} disabled={title.trim().length < 2}>
          <Plus size={14} /> Add
        </Button>
      </form>

      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const items = data.tasks.filter((t) => t.status === col.status);
          return (
            <section key={col.status} aria-label={col.label} className="min-w-0 rounded-xl border border-line bg-raised/40 p-2.5">
              <h3 className="mb-2 flex items-center gap-2 px-1.5 text-[13px] font-medium text-ink">
                <span className={cn("h-2 w-2 rounded-full", col.dot)} />
                {col.label}
                <span className="font-mono text-xs text-ink-faint">{items.length}</span>
              </h3>
              <ul className="space-y-2">
                {items.length === 0 && <li className="px-1.5 py-3 text-xs text-ink-faint">Nothing here.</li>}
                {items.map((t) => {
                  const i = order.indexOf(t.status);
                  return (
                    <li key={t.id} className="rounded-lg border border-line bg-surface p-3">
                      <p className={cn("text-sm text-ink", t.status === "DONE" && "text-ink-muted line-through")}>{t.title}</p>
                      <div className="mt-2.5 flex items-center gap-1.5">
                        {t.assignee ? <Avatar name={t.assignee.name} src={t.assignee.avatarUrl} size={20} /> : <span className="h-5 w-5 shrink-0 rounded-full border border-dashed border-line-strong" />}
                        <select
                          aria-label={`Assignee for ${t.title}`}
                          value={t.assigneeId ?? ""}
                          onChange={(e) => patch(t, { assigneeId: e.target.value || null })}
                          className="min-w-0 flex-1 truncate rounded bg-transparent py-0.5 text-xs text-ink-muted hover:text-ink focus:outline-none focus:ring-1 focus:ring-brand"
                        >
                          <option value="">Unassigned</option>
                          {members.map((m) => (
                            <option key={m.userId} value={m.userId}>
                              {m.user.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="mt-2 flex items-center justify-end gap-1 border-t border-line pt-2">
                        <button type="button" className="rounded p-1.5 text-ink-faint hover:bg-raised hover:text-ink disabled:opacity-30" disabled={i === 0} aria-label="Move back" onClick={() => patch(t, { status: order[i - 1] })}>
                          <ArrowLeft size={14} />
                        </button>
                        <button type="button" className="rounded p-1.5 text-ink-faint hover:bg-raised hover:text-ink disabled:opacity-30" disabled={i === 2} aria-label="Move forward" onClick={() => patch(t, { status: order[i + 1] })}>
                          <ArrowRight size={14} />
                        </button>
                        <button type="button" className="rounded p-1.5 text-ink-faint hover:bg-raised hover:text-rose-600" aria-label="Delete task" onClick={() => remove(t)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
