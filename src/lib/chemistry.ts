import { goalLabel, roleLabel } from "./constants";

const SLOT_MINUTES = 30;
const SLOTS_PER_WEEK = (7 * 24 * 60) / SLOT_MINUTES;
const WEEK_MINUTES = 7 * 24 * 60;

export type ScheduleMember = { timezone: string | null; availability: string[] };
export type MeetingWindow = { start: number; end: number };

export function utcOffsetMinutes(timeZone: string, at: Date = new Date()): number | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    }).formatToParts(at);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
    const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
    return Math.round((asUtc - Math.floor(at.getTime() / 1000) * 1000) / 60000);
  } catch {
    return null;
  }
}

function isFree(availability: string[], day: number, hour: number) {
  const weekend = day >= 5;
  return availability.some((a) => {
    if (a === "flexible") return hour >= 9 && hour < 22;
    if (a === "full-time") return hour >= 9 && hour < 21;
    if (a === "weekday-eve") return !weekend && hour >= 18 && hour < 22;
    if (a === "weekends") return weekend && hour >= 10 && hour < 22;
    return false;
  });
}

/** Half-hour slots of the week (Monday 00:00 UTC = slot 0) in which this person is free. */
export function freeSlots(member: ScheduleMember, at: Date = new Date()): Set<number> | null {
  if (!member.timezone || member.availability.length === 0) return null;
  const offset = utcOffsetMinutes(member.timezone, at);
  if (offset === null) return null;
  const free = new Set<number>();
  for (let slot = 0; slot < SLOTS_PER_WEEK; slot++) {
    const local = (((slot * SLOT_MINUTES + offset) % WEEK_MINUTES) + WEEK_MINUTES) % WEEK_MINUTES;
    const day = Math.floor(local / 1440);
    const hour = (local % 1440) / 60;
    if (isFree(member.availability, day, hour)) free.add(slot);
  }
  return free;
}

export function findMeetingWindows(members: ScheduleMember[], options: { minSlots?: number; limit?: number; at?: Date } = {}) {
  const { minSlots = 2, limit = 4, at } = options;
  const sets = members.map((m) => freeSlots(m, at));
  const usable = sets.filter((s): s is Set<number> => s !== null);
  const result = { windows: [] as MeetingWindow[], considered: usable.length, skipped: members.length - usable.length, sharedSlots: 0 };
  if (usable.length < 2) return result;

  const shared: number[] = [];
  for (let slot = 0; slot < SLOTS_PER_WEEK; slot++) if (usable.every((s) => s.has(slot))) shared.push(slot);
  result.sharedSlots = shared.length;

  const windows: MeetingWindow[] = [];
  let start = -1;
  let prev = -2;
  for (const slot of shared) {
    if (slot !== prev + 1) {
      if (start >= 0) windows.push({ start, end: prev + 1 });
      start = slot;
    }
    prev = slot;
  }
  if (start >= 0) windows.push({ start, end: prev + 1 });

  result.windows = windows
    .filter((w) => w.end - w.start >= minSlots)
    .sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start)
    .slice(0, limit);
  return result;
}

const REFERENCE_MONDAY = Date.UTC(2024, 0, 1);

/** Render a window in the viewer's own timezone, e.g. "Sat 7:00 PM – 10:00 PM". */
export function formatWindow(window: MeetingWindow, locale?: string, timeZone?: string) {
  const at = (slot: number) => new Date(REFERENCE_MONDAY + slot * SLOT_MINUTES * 60000);
  const day = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone });
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone });
  return `${day.format(at(window.start))} ${time.format(at(window.start))} – ${time.format(at(window.end))}`;
}

export type ChemistryMember = { roles: string[]; skillNames: string[]; goals: string[] };

export type Chemistry = {
  score: number;
  parts: { roles: number; skills: number; goals: number; schedule: number | null };
  insights: string[];
};

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function computeChemistry(members: ChemistryMember[], sharedSlots: number | null): Chemistry | null {
  if (members.length < 2) return null;
  const n = members.length;

  const distinctRoles = new Set(members.flatMap((m) => m.roles));
  const roles = clamp((Math.min(distinctRoles.size, Math.min(n, 4)) / Math.min(n, 4)) * 100);

  const allSkills = members.flatMap((m) => m.skillNames.map((s) => s.toLowerCase()));
  const uniqueSkills = new Set(allSkills);
  const uniqueRatio = allSkills.length ? uniqueSkills.size / allSkills.length : 0;
  const skills = clamp((uniqueRatio * 0.5 + Math.min(uniqueSkills.size, 12) / 12 * 0.5) * 100);

  const goalCounts = new Map<string, number>();
  for (const m of members) for (const g of new Set(m.goals)) goalCounts.set(g, (goalCounts.get(g) ?? 0) + 1);
  const [topGoal, topCount] = [...goalCounts.entries()].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  const goals = clamp((topCount / n) * 100);

  const schedule = sharedSlots === null ? null : clamp((Math.min(sharedSlots / 2, 10) / 10) * 100);

  const weights = { roles: 0.3, skills: 0.25, goals: 0.2, schedule: 0.25 };
  const active = schedule === null ? 1 - weights.schedule : 1;
  const score = clamp(
    (roles * weights.roles + skills * weights.skills + goals * weights.goals + (schedule ?? 0) * weights.schedule) / active
  );

  const insights: string[] = [];
  insights.push(
    distinctRoles.size >= Math.min(n, 3)
      ? `${distinctRoles.size} different roles: ${[...distinctRoles].slice(0, 3).map(roleLabel).join(", ")}`
      : "Most of the team covers the same role. A different skill set would balance it."
  );
  if (topGoal && topCount === n) insights.push(`Everyone is aiming for ${goalLabel(topGoal)}`);
  else if (topGoal && topCount > 1) insights.push(`${topCount} of ${n} share the goal ${goalLabel(topGoal)}`);
  else insights.push("No shared goal yet. Agree on what you're optimising for.");
  if (schedule !== null) {
    insights.push(sharedSlots! >= 2 ? `${Math.round(sharedSlots! / 2)} hours a week when everyone is free` : "No overlapping free time found");
  }
  return { score, parts: { roles, skills, goals, schedule }, insights };
}

export const ENDORSEMENT_TRAITS = [
  { value: "reliable", label: "Reliable" },
  { value: "communicator", label: "Great communicator" },
  { value: "problem-solver", label: "Problem solver" },
  { value: "fast-learner", label: "Fast learner" },
  { value: "leader", label: "Natural leader" },
  { value: "creative", label: "Creative" },
] as const;

export const ENDORSEMENT_VALUES = ENDORSEMENT_TRAITS.map((t) => t.value) as string[];

export function traitLabel(value: string) {
  return ENDORSEMENT_TRAITS.find((t) => t.value === value)?.label ?? value;
}
