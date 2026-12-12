import { prisma } from "./db";
import { memberInclude, publicUserSelect } from "./public-user";
import { computeTeamFit, teamCoverage, toTeamNeeds, type MatchUser } from "./matching";

export const teamInclude = {
  members: memberInclude,
  event: { select: { id: true, title: true, startDate: true, endDate: true, maxTeamSize: true } },
} as const;

export async function loadMatchUser(userId: string): Promise<(MatchUser & { id: string }) | null> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: publicUserSelect });
  return u as any;
}

/** Decorate teams with viewer-specific state: membership, request status, fit + coverage. */
export async function decorateTeams(teams: any[], meId: string) {
  if (!teams.length) return [];
  const me = await loadMatchUser(meId);
  const requests = await prisma.teamRequest.findMany({
    where: { userId: meId, teamId: { in: teams.map((t) => t.id) } },
    select: { id: true, teamId: true, kind: true, status: true },
  });
  const byTeam = new Map<string, { id: string; teamId: string; kind: string; status: string }>(
    (requests as { id: string; teamId: string; kind: string; status: string }[]).map((r) => [r.teamId, r])
  );

  return teams.map((t) => {
    const needs = toTeamNeeds(t);
    const isMember = t.members.some((m: any) => m.userId === meId);
    const cap = t.event ? Math.min(t.maxMembers, t.event.maxTeamSize) : t.maxMembers;
    const fit = me && !isMember ? computeTeamFit(me, needs) : null;
    const req = byTeam.get(t.id);
    return {
      ...t,
      capacity: cap,
      isMember,
      isLeader: t.leaderId === meId,
      isFull: t.members.length >= cap,
      myRequest: req && req.status === "PENDING" ? req : null,
      fit,
      coverage: teamCoverage(needs),
    };
  });
}
