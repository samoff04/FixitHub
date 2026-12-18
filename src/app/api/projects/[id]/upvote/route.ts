import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, limited, requireUser } from "@/lib/api-helpers";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`upvote:${me}`, 120, 60 * 60 * 1000);
  if (rl) return rl;

  const project = await prisma.project.findUnique({ where: { id: params.id }, select: { id: true, teamId: true } });
  if (!project) return fail("Project not found", 404);
  const onTeam = await prisma.teamMember.findUnique({ where: { teamId_userId: { teamId: project.teamId, userId: me } }, select: { id: true } });
  if (onTeam) return fail("You can't upvote your own team's project.", 409);

  await prisma.projectUpvote.upsert({
    where: { projectId_userId: { projectId: project.id, userId: me } },
    create: { projectId: project.id, userId: me },
    update: {},
  });
  return NextResponse.json({ success: true });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  await prisma.projectUpvote.deleteMany({ where: { projectId: params.id, userId: me } });
  return NextResponse.json({ success: true });
}
