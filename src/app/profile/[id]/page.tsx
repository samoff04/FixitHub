"use client";

import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Check, Clock, Flag, MessageSquare, Pencil, Plus, UserPlus, X } from "lucide-react";
import { Page } from "@/components/page-shell";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  Input,
  Select,
  Skeleton,
  Textarea,
} from "@/components/ui";
import { useToast } from "@/components/providers";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { fetcher } from "@/lib/fetcher";
import { AVAILABILITY_OPTIONS, availabilityLabel, GOAL_OPTIONS, REPORT_REASONS, ROLE_OPTIONS, SKILL_LEVELS, goalLabel, roleLabel } from "@/lib/constants";
import { keys } from "@/lib/keys";
import { formatDate } from "@/lib/utils";

type SkillDraft = { name: string; level: string };
type Draft = {
  name: string;
  college: string;
  bio: string;
  avatarUrl: string;
  roles: string[];
  goals: string[];
  availability: string[];
  skills: SkillDraft[];
};

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { push } = useToast();

  const { data, error, mutate } = useSWR(keys.profile(id), fetcher, { keepPreviousData: false });

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [skillInput, setSkillInput] = useState("");
  const [skillLevel, setSkillLevel] = useState("intermediate");
  const [connecting, setConnecting] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState("");
  const [sendingReport, setSendingReport] = useState(false);
  const welcomed = useRef(false);

  const debouncedSkill = useDebounce(skillInput.trim(), 250);
  const { data: suggestions } = useSWR(
    editing && debouncedSkill ? `/api/skills?q=${encodeURIComponent(debouncedSkill)}` : null
  );

  const user = data?.user;
  const isSelf = !!user?.isSelf;
  const welcome = searchParams.get("welcome") === "1";

  function startEdit() {
    if (!user) return;
    setDraft({
      name: user.name ?? "",
      college: user.college ?? "",
      bio: user.bio ?? "",
      avatarUrl: user.avatarUrl ?? "",
      roles: user.roles ?? [],
      goals: user.goals ?? [],
      availability: user.availability ?? [],
      skills: (user.skills ?? []).map((s: any) => ({ name: s.skill.name, level: s.level })),
    });
    setEditing(true);
  }

  // New accounts land here with ?welcome=1 and go straight into editing.
  useEffect(() => {
    if (welcome && isSelf && !welcomed.current) {
      welcomed.current = true;
      startEdit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [welcome, isSelf, user?.id]);

  if (error) {
    return (
      <Page size="md">
        <EmptyState
          icon={X}
          title={(error as Error).message === "This profile is private" ? "This profile is private" : "Profile not found"}
          description="You can't view this profile right now."
        />
      </Page>
    );
  }

  if (!user) {
    return (
      <Page size="md">
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="mt-4 h-28 w-full rounded-xl" />
        <Skeleton className="mt-4 h-28 w-full rounded-xl" />
      </Page>
    );
  }

  function updateDraft(patch: Partial<Draft>) {
    setDraft((d) => (d ? { ...d, ...patch } : d));
  }

  function toggleValue(key: "roles" | "goals" | "availability", value: string) {
    if (!draft) return;
    const list = draft[key];
    updateDraft({ [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] } as Partial<Draft>);
  }

  function addSkill() {
    const name = skillInput.trim();
    if (!name || !draft) return;
    if (draft.skills.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
      setSkillInput("");
      return;
    }
    if (draft.skills.length >= 25) {
      push("You can list up to 25 skills.", "info");
      return;
    }
    updateDraft({ skills: [...draft.skills, { name, level: skillLevel }] });
    setSkillInput("");
  }

  async function save() {
    if (!draft) return;
    if (draft.name.trim().length < 2) {
      push("Enter your name (at least 2 characters).", "error");
      return;
    }
    setSaving(true);
    try {
      await api("/api/profile/me", {
        method: "PATCH",
        body: {
          name: draft.name.trim(),
          college: draft.college.trim(),
          bio: draft.bio.trim(),
          avatarUrl: draft.avatarUrl.trim(),
          roles: draft.roles,
          goals: draft.goals,
          availability: draft.availability,
          skills: draft.skills,
        },
      });
      push("Profile saved.", "success");
      setEditing(false);
      await mutate();
      if (welcome) router.replace("/profile/me");
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not save your profile.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function connect() {
    setConnecting(true);
    try {
      await api("/api/connections", { method: "POST", body: { receiverId: user.id } });
      push(`Request sent to ${user.name}.`, "success");
      await mutate();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not send the request.", "error");
    } finally {
      setConnecting(false);
    }
  }

  async function message() {
    try {
      const res = await api("/api/conversations", { method: "POST", body: { targetUserId: user.id } });
      router.push(`/messages?c=${res.conversation.id}`);
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not open the conversation.", "error");
    }
  }

  async function submitReport() {
    setSendingReport(true);
    try {
      await api("/api/reports", {
        method: "POST",
        body: { reportedUserId: user.id, reason: reportReason, details: reportDetails.trim() || undefined },
      });
      push("Report submitted. Our moderators will review it.", "success");
      setReporting(false);
      setReportDetails("");
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not submit the report.", "error");
    } finally {
      setSendingReport(false);
    }
  }

  const status: string = user.connectionStatus ?? "none";

  return (
    <Page size="md">
      {welcome && editing && (
        <div className="mb-4 rounded-lg border border-brand/30 bg-brand-soft px-4 py-3 text-sm text-brand-text">
          Welcome to FixitHub. Add your skills, roles and goals so we can match you with the right people.
        </div>
      )}

      <Card>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <Avatar
            name={editing && draft ? draft.name || user.name : user.name}
            src={editing && draft ? draft.avatarUrl || null : user.avatarUrl}
            size={72}
            online={isSelf ? undefined : user.isOnline}
          />

          <div className="min-w-0 flex-1">
            {editing && draft ? (
              <div className="space-y-4">
                <Field label="Name" htmlFor="p-name">
                  <Input id="p-name" value={draft.name} onChange={(e) => updateDraft({ name: e.target.value })} />
                </Field>
                <Field label="College" htmlFor="p-college">
                  <Input
                    id="p-college"
                    placeholder="Where do you study?"
                    value={draft.college}
                    onChange={(e) => updateDraft({ college: e.target.value })}
                  />
                </Field>
                <Field label="Bio" htmlFor="p-bio" hint={`${draft.bio.length}/500`}>
                  <Textarea
                    id="p-bio"
                    rows={3}
                    maxLength={500}
                    placeholder="What are you working on, and what do you want to build next?"
                    value={draft.bio}
                    onChange={(e) => updateDraft({ bio: e.target.value })}
                  />
                </Field>
                <Field label="Photo URL" htmlFor="p-avatar" hint="Optional. Link to an image.">
                  <Input
                    id="p-avatar"
                    type="url"
                    placeholder="https://"
                    value={draft.avatarUrl}
                    onChange={(e) => updateDraft({ avatarUrl: e.target.value })}
                  />
                </Field>
              </div>
            ) : (
              <>
                <h1 className="text-xl font-semibold tracking-tight text-ink">{user.name}</h1>
                <p className="mt-0.5 text-sm text-ink-faint">
                  @{user.username}
                  {user.college ? ` · ${user.college}` : ""}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">{user.bio || "No bio yet."}</p>
                <p className="mt-3 text-xs text-ink-faint">Joined {formatDate(user.createdAt)}</p>
              </>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">
            {isSelf ? (
              editing ? (
                <>
                  <Button loading={saving} onClick={save}>
                    <Check size={14} /> Save
                  </Button>
                  <Button variant="secondary" disabled={saving} onClick={() => setEditing(false)}>
                    Cancel
                  </Button>
                </>
              ) : (
                <Button variant="secondary" onClick={startEdit}>
                  <Pencil size={14} /> Edit profile
                </Button>
              )
            ) : (
              <>
                {status === "connected" && (
                  <Button onClick={message}>
                    <MessageSquare size={14} /> Message
                  </Button>
                )}
                {status === "none" && (
                  <Button loading={connecting} onClick={connect}>
                    <UserPlus size={14} /> Connect
                  </Button>
                )}
                {status === "pending_sent" && (
                  <Button variant="secondary" disabled>
                    <Clock size={14} /> Request sent
                  </Button>
                )}
                {status === "pending_received" && (
                  <Button variant="secondary" onClick={() => router.push("/dashboard")}>
                    Respond to request
                  </Button>
                )}
                <Button variant="ghost" onClick={() => setReporting((r) => !r)}>
                  <Flag size={14} /> Report
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      {reporting && !isSelf && (
        <Card className="mt-4 space-y-4">
          <p className="text-sm font-medium text-ink">Report {user.name}</p>
          <Field label="Reason" htmlFor="r-reason">
            <Select id="r-reason" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
              {REPORT_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Details" htmlFor="r-details" hint="Optional. Tell us what happened.">
            <Textarea
              id="r-details"
              rows={3}
              maxLength={1000}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
            />
          </Field>
          <div className="flex gap-2">
            <Button variant="danger" loading={sendingReport} onClick={submitReport}>
              Submit report
            </Button>
            <Button variant="ghost" onClick={() => setReporting(false)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      <Card className="mt-4">
        <h2 className="text-sm font-medium text-ink">Skills</h2>

        {editing && draft ? (
          <>
            <div className="mt-3 flex flex-wrap gap-2">
              {draft.skills.length === 0 && <p className="text-sm text-ink-faint">No skills added yet.</p>}
              {draft.skills.map((skill, index) => (
                <Badge key={skill.name} className="gap-1.5 py-1 pl-2.5 pr-1.5">
                  {skill.name}
                  <span className="text-ink-faint">· {skill.level}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${skill.name}`}
                    onClick={() => updateDraft({ skills: draft.skills.filter((_, i) => i !== index) })}
                    className="rounded text-ink-faint hover:text-ink"
                  >
                    <X size={12} />
                  </button>
                </Badge>
              ))}
            </div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Input
                list="skill-suggestions"
                placeholder="Add a skill, e.g. React"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkill();
                  }
                }}
              />
              <datalist id="skill-suggestions">
                {(suggestions?.skills ?? []).map((s: any) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
              <div className="sm:w-44">
                <Select value={skillLevel} onChange={(e) => setSkillLevel(e.target.value)} aria-label="Skill level">
                  {SKILL_LEVELS.map((level) => (
                    <option key={level.value} value={level.value}>
                      {level.label}
                    </option>
                  ))}
                </Select>
              </div>
              <Button variant="secondary" onClick={addSkill} disabled={!skillInput.trim()}>
                <Plus size={14} /> Add
              </Button>
            </div>
          </>
        ) : user.skills.length === 0 ? (
          <p className="mt-3 text-sm text-ink-faint">{isSelf ? "Add your skills to get better matches." : "No skills listed."}</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {user.skills.map((s: any) => (
              <Badge key={s.id} className="py-1">
                {s.skill.name}
                <span className="text-ink-faint">· {s.level}</span>
              </Badge>
            ))}
          </div>
        )}
      </Card>

      <Card className="mt-4 space-y-5">
        <div>
          <h2 className="text-sm font-medium text-ink">Roles</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {editing && draft ? (
              ROLE_OPTIONS.map((role) => (
                <Chip key={role.value} active={draft.roles.includes(role.value)} onClick={() => toggleValue("roles", role.value)}>
                  {role.label}
                </Chip>
              ))
            ) : user.roles.length === 0 ? (
              <p className="text-sm text-ink-faint">No roles selected.</p>
            ) : (
              user.roles.map((role: string) => (
                <Badge key={role} tone="brand">
                  {roleLabel(role)}
                </Badge>
              ))
            )}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-medium text-ink">Goals</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {editing && draft ? (
              GOAL_OPTIONS.map((goal) => (
                <Chip key={goal.value} active={draft.goals.includes(goal.value)} onClick={() => toggleValue("goals", goal.value)}>
                  {goal.label}
                </Chip>
              ))
            ) : user.goals.length === 0 ? (
              <p className="text-sm text-ink-faint">No goals selected.</p>
            ) : (
              user.goals.map((goal: string) => (
                <Badge key={goal} tone="brand">
                  {goalLabel(goal)}
                </Badge>
              ))
            )}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-medium text-ink">Availability</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {editing && draft ? (
              AVAILABILITY_OPTIONS.map((a) => (
                <Chip key={a.value} active={draft.availability.includes(a.value)} onClick={() => toggleValue("availability", a.value)}>
                  {a.label}
                </Chip>
              ))
            ) : (user.availability ?? []).length === 0 ? (
              <p className="text-sm text-ink-faint">Not set.</p>
            ) : (
              user.availability.map((a: string) => (
                <Badge key={a} tone="brand">
                  {availabilityLabel(a)}
                </Badge>
              ))
            )}
          </div>
        </div>
      </Card>
    </Page>
  );
}