import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { teamSchema } from "@/lib/validations";
import { fail, readJson, requireUser } from "@/lib/api-helpers";
import { decorateTeams, teamInclude } from "@/lib/team-view";
import { notifyTeamUpdate } from "@/lib/team-service";
import { emitToUser } from "@/lib/socket-server";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const team = await prisma.team.findUnique({ where: { id: params.id }, include: teamInclude });
  if (!team) return fail("Team not found", 404);
  const [decorated] = await decorateTeams([team], me);
  const convo = decorated.isMember
    ? await prisma.conversation.findUnique({ where: { teamId: team.id }, select: { id: true } })
    : null;
  const pendingApplications = decorated.isLeader
    ? await prisma.teamRequest.count({ where: { teamId: team.id, status: "PENDING", kind: "APPLICATION" } })
    : 0;
  return NextResponse.json({ team: { ...decorated, conversationId: convo?.id ?? null, pendingApplications } });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const team = await prisma.team.findUnique({
    where: { id: params.id },
    include: { members: { select: { userId: true } }, event: { select: { maxTeamSize: true } } },
  });
  if (!team) return fail("Team not found", 404);
  if (team.leaderId !== me) return fail("Only the team leader can edit this team", 403);

  const parsed = teamSchema.partial().safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  const data = { ...parsed.data };

  // The event can't change after creation — it would orphan applications and rosters.
  delete (data as any).eventId;

  if (data.maxMembers !== undefined) {
    const cap = team.event ? Math.min(data.maxMembers, team.event.maxTeamSize) : data.maxMembers;
    if (cap < team.members.length) return fail(`You already have ${team.members.length} members — remove someone first`, 409);
    data.maxMembers = cap;
  }

  const updated = await prisma.team.update({ where: { id: params.id }, data, include: teamInclude });
  await notifyTeamUpdate(team.id);
  const [decorated] = await decorateTeams([updated], me);
  return NextResponse.json({ team: decorated });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const team = await prisma.team.findUnique({ where: { id: params.id }, include: { members: { select: { userId: true } } } });
  if (!team) return fail("Team not found", 404);
  if (team.leaderId !== me) return fail("Only the team leader can delete this team", 403);

  await prisma.team.delete({ where: { id: params.id } });
  for (const m of team.members) emitToUser(m.userId, "team:update", { teamId: team.id, deleted: true });
  return NextResponse.json({ success: true });
}
