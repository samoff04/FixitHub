import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, requireUser } from "@/lib/api-helpers";
import { createNotification } from "@/lib/notifications";
import { removeMemberFromTeam } from "@/lib/team-service";

export async function DELETE(_req: Request, { params }: { params: { id: string; userId: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const team = await prisma.team.findUnique({ where: { id: params.id }, include: { members: { select: { userId: true } } } });
  if (!team) return fail("Team not found", 404);

  const isSelfLeave = params.userId === me;
  const isLeaderRemoving = team.leaderId === me;
  if (!isSelfLeave && !isLeaderRemoving) return fail("Only the leader can remove members", 403);
  if (params.userId === team.leaderId) return fail("The leader can't leave — delete the team instead", 400);
  if (!team.members.some((m) => m.userId === params.userId)) return fail("That person isn't on this team", 404);

  await removeMemberFromTeam(team.id, params.userId);

  if (isLeaderRemoving && !isSelfLeave) {
    await createNotification({
      userId: params.userId,
      type: "TEAM_REMOVED",
      title: "Removed from team",
      body: `You were removed from "${team.name}"`,
      link: `/teams`,
    });
  } else {
    const who = await prisma.user.findUnique({ where: { id: me }, select: { name: true } });
    await createNotification({
      userId: team.leaderId,
      type: "TEAM_DECISION",
      title: "A member left",
      body: `${who?.name ?? "Someone"} left "${team.name}"`,
      link: `/teams/${team.id}`,
    });
  }
  return NextResponse.json({ success: true });
}
