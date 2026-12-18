import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { taskUpdateSchema } from "@/lib/validations";
import { fail, limited, readJson, requireUser } from "@/lib/api-helpers";
import { broadcastTaskUpdate } from "@/lib/tasks";
import { createNotification } from "@/lib/notifications";

async function loadForMember(taskId: string, userId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId }, select: { id: true, teamId: true, title: true } });
  if (!task) return { error: fail("Task not found", 404) } as const;
  const member = await prisma.teamMember.findUnique({ where: { teamId_userId: { teamId: task.teamId, userId } }, select: { id: true } });
  if (!member) return { error: fail("Only team members can change tasks.", 403) } as const;
  return { task } as const;
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`task-edit:${me}`, 300, 60 * 60 * 1000);
  if (rl) return rl;

  const loaded = await loadForMember(params.id, me);
  if ("error" in loaded) return loaded.error;

  const parsed = taskUpdateSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Nothing valid to update.");

  const { assigneeId } = parsed.data;
  if (assigneeId) {
    const ok = await prisma.teamMember.findUnique({ where: { teamId_userId: { teamId: loaded.task.teamId, userId: assigneeId } }, select: { id: true } });
    if (!ok) return fail("You can only assign tasks to team members.");
  }

  const task = await prisma.task.update({ where: { id: params.id }, data: parsed.data, select: { id: true, title: true, status: true, assigneeId: true } });
  if (assigneeId && assigneeId !== me) {
    await createNotification({ userId: assigneeId, type: "EVENT_UPDATE", title: "A task was assigned to you", body: task.title, link: `/teams/${loaded.task.teamId}?tab=board` });
  }
  await broadcastTaskUpdate(loaded.task.teamId);
  return NextResponse.json({ task });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const loaded = await loadForMember(params.id, me);
  if ("error" in loaded) return loaded.error;
  await prisma.task.delete({ where: { id: params.id } });
  await broadcastTaskUpdate(loaded.task.teamId);
  return NextResponse.json({ success: true });
}
