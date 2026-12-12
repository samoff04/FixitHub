import { roleLabel, goalLabel, availabilityLabel } from "./constants";

/**
 * Explainable matching. Every score is 0–100 and comes with human-readable
 * reasons, so the UI can show *why* someone is a fit instead of a black box.
 */

export type MatchUser = {
  skills: { skillId?: string; skill?: { id?: string; name: string } | null; name?: string }[];
  roles: string[];
  goals: string[];
  availability?: string[];
};

export type MatchResult = {
  score: number;
  reasons: string[];
  parts: { skills: number; roles: number; goals: number; availability: number };
};

const skillKey = (s: MatchUser["skills"][number]) => (s.skill?.name ?? s.name ?? s.skillId ?? "").toLowerCase();
const skillName = (s: MatchUser["skills"][number]) => s.skill?.name ?? s.name ?? "";
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** 0 hits → 0, 1 hit → 70, 2+ → 100. One shared goal already counts for a lot. */
const tier = (n: number) => (n >= 2 ? 100 : n === 1 ? 70 : 0);

function overlap(a: string[], b: string[]) {
  const set = new Set(b);
  return a.filter((x) => set.has(x));
}

/** Person ↔ person compatibility (used in Discover). */
export function computeCompatibility(me: MatchUser, other: MatchUser): MatchResult {
  const mine = new Map(me.skills.map((s) => [skillKey(s), skillName(s)]));
  const theirs = new Map(other.skills.map((s) => [skillKey(s), skillName(s)]));
  const shared = [...theirs.keys()].filter((k) => mine.has(k));
  const theyAdd = [...theirs.keys()].filter((k) => !mine.has(k));

  // Teammates are strongest when they bring *different* strengths but share a language.
  const skills = clamp(Math.min(theyAdd.length, 4) * 10 + Math.min(shared.length, 3) * 8);
  const newRoles = other.roles.filter((r) => !me.roles.includes(r));
  const roles = clamp((newRoles.length ? 35 : 0) + Math.min(newRoles.length, 2) * 10);
  const sharedGoals = overlap(me.goals, other.goals);
  const goals = tier(sharedGoals.length);
  const sharedAvail = overlap(me.availability ?? [], other.availability ?? []);
  const availability = tier(sharedAvail.length);

  const score = clamp(skills * 0.35 + roles * 0.25 + goals * 0.2 + availability * 0.2);

  const reasons: string[] = [];
  if (newRoles.length) reasons.push(`Brings ${newRoles.slice(0, 2).map(roleLabel).join(" + ")} you don't cover`);
  if (theyAdd.length) reasons.push(`Adds ${theyAdd.slice(0, 3).map((k) => theirs.get(k)).join(", ")}`);
  if (shared.length) reasons.push(`Shared stack: ${shared.slice(0, 3).map((k) => theirs.get(k)).join(", ")}`);
  if (sharedGoals.length) reasons.push(`Both into ${sharedGoals.slice(0, 2).map(goalLabel).join(" & ")}`);
  if (sharedAvail.length) reasons.push(`Free ${sharedAvail.slice(0, 2).map(availabilityLabel).join(" & ").toLowerCase()}`);

  return { score, reasons, parts: { skills, roles, goals, availability } };
}

export type TeamNeeds = {
  members: { roles: string[]; skillNames: string[]; goals: string[]; availability: string[] }[];
  lookingForRoles: string[];
  lookingForSkills: string[];
};

/** How well does this person fill the gaps in a team? Returns 0–100 + reasons. */
export function computeTeamFit(candidate: MatchUser, team: TeamNeeds): MatchResult {
  const candSkills = new Set(candidate.skills.map(skillKey));
  const candSkillNames = new Map(candidate.skills.map((s) => [skillKey(s), skillName(s)]));
  const teamRoles = new Set(team.members.flatMap((m) => m.roles));
  const teamSkills = new Set(team.members.flatMap((m) => m.skillNames.map((n) => n.toLowerCase())));

  const roleHits = overlap(candidate.roles, team.lookingForRoles);
  const skillHits = team.lookingForSkills.filter((s) => candSkills.has(s.toLowerCase()));
  const newRoles = candidate.roles.filter((r) => !teamRoles.has(r));
  const newSkills = [...candSkills].filter((s) => !teamSkills.has(s));

  const wantsRoles = team.lookingForRoles.length > 0;
  const wantsSkills = team.lookingForSkills.length > 0;

  const roles = clamp(
    wantsRoles ? (roleHits.length / team.lookingForRoles.length) * 100 : newRoles.length ? 60 : 20
  );
  const skills = clamp(
    wantsSkills
      ? (skillHits.length / team.lookingForSkills.length) * 100
      : Math.min(newSkills.length, 4) * 22
  );

  const teamGoals = team.members.flatMap((m) => m.goals);
  const goalHits = candidate.goals.filter((g) => teamGoals.includes(g));
  const goals = tier(new Set(goalHits).size);

  const teamAvail = team.members.flatMap((m) => m.availability);
  const availHits = (candidate.availability ?? []).filter((a) => teamAvail.includes(a));
  const availability = tier(new Set(availHits).size);

  const score = clamp(roles * 0.35 + skills * 0.35 + goals * 0.15 + availability * 0.15);

  const reasons: string[] = [];
  if (roleHits.length) reasons.push(`Fills ${roleHits.map(roleLabel).join(" + ")} — a role you're hiring for`);
  else if (newRoles.length) reasons.push(`Adds ${newRoles.slice(0, 2).map(roleLabel).join(" + ")} to the team`);
  if (skillHits.length) reasons.push(`Knows ${skillHits.slice(0, 3).map((s) => candSkillNames.get(s.toLowerCase()) ?? s).join(", ")}`);
  else if (!wantsSkills && newSkills.length)
    reasons.push(`New skills: ${newSkills.slice(0, 3).map((k) => candSkillNames.get(k)).join(", ")}`);
  if (goalHits.length) reasons.push(`Same goal: ${[...new Set(goalHits)].slice(0, 2).map(goalLabel).join(" & ")}`);
  if (availHits.length) reasons.push(`Overlapping time: ${[...new Set(availHits)].slice(0, 2).map(availabilityLabel).join(" & ").toLowerCase()}`);

  return { score, reasons, parts: { skills, roles, goals, availability } };
}

/** Which of the wanted roles/skills the team has already covered vs still needs. */
export function teamCoverage(team: TeamNeeds & { wantedRoles?: string[] }) {
  const have = new Set(team.members.flatMap((m) => m.roles));
  const haveSkills = new Set(team.members.flatMap((m) => m.skillNames.map((s) => s.toLowerCase())));
  const roleGaps = team.lookingForRoles.filter((r) => !have.has(r));
  const skillGaps = team.lookingForSkills.filter((s) => !haveSkills.has(s.toLowerCase()));
  const total = team.lookingForRoles.length + team.lookingForSkills.length;
  const covered = total - roleGaps.length - skillGaps.length;
  return {
    roleGaps,
    skillGaps,
    coverage: total === 0 ? null : clamp((covered / total) * 100),
  };
}

export function toTeamNeeds(team: {
  lookingForRoles: string[];
  lookingForSkills: string[];
  members: { user: { roles: string[]; goals?: string[]; availability: string[]; skills: { skill: { name: string } }[] } }[];
}): TeamNeeds {
  return {
    lookingForRoles: team.lookingForRoles,
    lookingForSkills: team.lookingForSkills,
    members: team.members.map((m) => ({
      roles: m.user.roles,
      goals: m.user.goals ?? [],
      availability: m.user.availability,
      skillNames: m.user.skills.map((s) => s.skill.name),
    })),
  };
}
