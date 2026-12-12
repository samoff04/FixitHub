import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, requireUser } from "@/lib/api-helpers";
import { publicUserSelect } from "@/lib/public-user";
import { computeCompatibility, computeTeamFit, toTeamNeeds } from "@/lib/matching";
import { decorateTeams, teamInclude, loadMatchUser } from "@/lib/team-view";

/**
 * The hackathon Team Builder.
 *  - teams: ranked by how well *I* fill their gaps
 *  - people: registered people still looking for a team, ranked by compatibility with me
 *  - myTeam: if I'm a leader, the people who best fill my team's gaps
 */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const event = await prisma.event.findUnique({ where: { id: params.id }, select: { id: true } });
  if (!event) return fail("Event not found", 404);

  const [meUser, teamRows, pool, myMembership] = await Promise.all([
    loadMatchUser(me),
    prisma.team.findMany({ where: { eventId: params.id }, include: teamInclude, orderBy: { createdAt: "desc" } }),
    prisma.eventParticipant.findMany({
      where: { eventId: params.id, lookingForTeam: true, userId: { not: me } },
      include: { user: { select: publicUserSelect } },
      take: 80,
    }),
    prisma.teamMember.findFirst({ where: { userId: me, team: { eventId: params.id } }, select: { teamId: true, role: true } }),
  ]);

  const teams = await decorateTeams(teamRows, me);
  const joinable = teams.filter((t) => !t.isMember);
  joinable.sort((a, b) => (b.fit?.score ?? 0) - (a.fit?.score ?? 0));

  const people = pool
    .map((p) => ({
      ...p.user,
      note: p.note,
      fit: meUser ? computeCompatibility(meUser, p.user as any) : { score: 0, reasons: [], parts: { skills: 0, roles: 0, goals: 0, availability: 0 } },
    }))
    .sort((a, b) => b.fit.score - a.fit.score);

  // If I lead a team, rank the pool against my team's gaps instead.
  let recruits: any[] = [];
  const myTeamRow = teamRows.find((t) => t.leaderId === me);
  if (myTeamRow) {
    const needs = toTeamNeeds(myTeamRow as any);
    const pending = await prisma.teamRequest.findMany({ where: { teamId: myTeamRow.id, status: "PENDING" }, select: { userId: true, kind: true } });
    const pm = new Map(pending.map((p) => [p.userId, p.kind]));
    recruits = pool
      .map((p) => ({ ...p.user, note: p.note, fit: computeTeamFit(p.user as any, needs), pending: pm.get(p.userId) ?? null }))
      .sort((a, b) => b.fit.score - a.fit.score)
      .slice(0, 10);
  }

  return NextResponse.json({
    myTeamId: myMembership?.teamId ?? null,
    iLead: !!myTeamRow,
    teams: joinable,
    people: people.slice(0, 24),
    recruits,
  });
}
