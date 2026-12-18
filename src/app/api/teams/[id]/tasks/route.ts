import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { taskCreateSchema } from "@/lib/validations";
import { fail, limited, readJson, requireUser } from "@/lib/api-helpers";
import { miniUserSelect } from "@/lib/public-user";
import { broadcastTaskUpdate } from "@/lib/tasks";
import { createNotification } from "@/lib/notifications";

const MAX_TASKS = 200;

async function isMember(teamId: string, userId: string) {
  return !!(await prisma.teamMember.findUnique({ where: { teamId_userId: { teamId, userId } }, select: { id: true } }));
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  if (!(await isMember(params.id, me))) return fail("Only team members can see the board.", 403);

  const tasks = await prisma.task.findMany({
    where: { teamId: params.id },
    orderBy: { createdAt: "asc" },
    take: MAX_TASKS,
    select: { id: true, title: true, status: true, assigneeId: true, createdAt: true, assignee: { select: miniUserSelect } },
  });
  return NextResponse.json({ tasks });
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`task:${me}`, 120, 60 * 60 * 1000);
  if (rl) return rl;
  if (!(await isMember(params.id, me))) return fail("Only team members can add tasks.", 403);

  const parsed = taskCreateSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Give the task a title (2 to 120 characters).");

  const assigneeId = parsed.data.assigneeId ?? null;
  if (assigneeId && !(await isMember(params.id, assigneeId))) return fail("You can only assign tasks to team members.");
  if ((await prisma.task.count({ where: { teamId: params.id } })) >= MAX_TASKS) return fail("This board is full. Delete finished tasks first.", 409);

  const task = await prisma.task.create({
    data: { teamId: params.id, title: parsed.data.title, assigneeId, createdById: me },
    select: { id: true, title: true, status: true, assigneeId: true, createdAt: true, assignee: { select: miniUserSelect } },
  });

  if (assigneeId && assigneeId !== me) {
    await createNotification({ userId: assigneeId, type: "EVENT_UPDATE", title: "New task assigned to you", body: task.title, link: `/teams/${params.id}?tab=board` });
  }
  await broadcastTaskUpdate(params.id);
  return NextResponse.json({ task }, { status: 201 });
}
