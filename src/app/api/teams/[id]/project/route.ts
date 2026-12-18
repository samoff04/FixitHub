import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { projectSchema } from "@/lib/validations";
import { fail, limited, readJson, requireUser } from "@/lib/api-helpers";

async function isLeader(teamId: string, userId: string) {
  const team = await prisma.team.findUnique({ where: { id: teamId }, select: { leaderId: true } });
  return team?.leaderId === userId;
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const project = await prisma.project.findUnique({ where: { teamId: params.id } });
  return NextResponse.json({ project });
}

/** Leader publishes or updates the team's showcase entry. */
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`project:${me}`, 20, 60 * 60 * 1000);
  if (rl) return rl;
  if (!(await isLeader(params.id, me))) return fail("Only the team leader can publish the project.", 403);

  const parsed = projectSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the project details.");

  const data = parsed.data;
  const project = await prisma.project.upsert({
    where: { teamId: params.id },
    create: { ...data, teamId: params.id },
    update: data,
  });
  return NextResponse.json({ project });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  if (!(await isLeader(params.id, me))) return fail("Only the team leader can remove the project.", 403);
  await prisma.project.deleteMany({ where: { teamId: params.id } });
  return NextResponse.json({ success: true });
}
