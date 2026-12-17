import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, requireUser } from "@/lib/api-helpers";
import { broadcastIdeaUpdate } from "@/lib/ideas";

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const idea = await prisma.idea.findUnique({ where: { id: params.id }, include: { event: { select: { organizerId: true } } } });
  if (!idea) return fail("Idea not found", 404);
  if (idea.authorId !== me && idea.event.organizerId !== me) return fail("Only the author or the organizer can remove this idea", 403);

  await prisma.idea.delete({ where: { id: idea.id } });
  await broadcastIdeaUpdate(idea.eventId);
  return NextResponse.json({ success: true });
}
