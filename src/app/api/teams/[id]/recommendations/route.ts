import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, requireUser } from "@/lib/api-helpers";
import { publicUserSelect } from "@/lib/public-user";
import { computeTeamFit, toTeamNeeds } from "@/lib/matching";
import { teamInclude } from "@/lib/team-view";

/** Leader-only: who should we recruit? Ranked by how well they fill the team's gaps. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const team = await prisma.team.findUnique({ where: { id: params.id }, include: teamInclude });
  if (!team) return fail("Team not found", 404);
  if (team.leaderId !== me) return fail("Only the team leader can see recommendations", 403);

  const memberIds = team.members.map((m) => m.userId);
  const pending = await prisma.teamRequest.findMany({ where: { teamId: team.id, status: "PENDING" }, select: { userId: true, kind: true } });
  const pendingMap = new Map(pending.map((p) => [p.userId, p.kind]));

  // Pool: people registered for the event who still need a team; otherwise open profiles.
  let pool: any[];
  if (team.eventId) {
    const busy = await prisma.teamMember.findMany({ where: { team: { eventId: team.eventId } }, select: { userId: true } });
    const rows = await prisma.eventParticipant.findMany({
      where: { eventId: team.eventId, lookingForTeam: true, userId: { notIn: busy.map((b) => b.userId) } },
      include: { user: { select: publicUserSelect } },
      take: 100,
    });
    pool = rows.map((r) => ({ ...r.user, note: r.note }));
  } else {
    pool = await prisma.user.findMany({
      where: { id: { notIn: memberIds }, settings: { profileVisibility: { not: "private" } } },
      select: publicUserSelect,
      take: 100,
    });
  }

  const needs = toTeamNeeds(team as any);
  const candidates = pool
    .map((u) => ({ ...u, fit: computeTeamFit(u, needs), pending: pendingMap.get(u.id) ?? null }))
    .sort((a, b) => b.fit.score - a.fit.score)
    .slice(0, 12);

  return NextResponse.json({ candidates });
}
