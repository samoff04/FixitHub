import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, limited, requireUser } from "@/lib/api-helpers";
import { broadcastIdeaUpdate } from "@/lib/ideas";
import { createNotification } from "@/lib/notifications";

async function loadIdea(id: string) {
  return prisma.idea.findUnique({ where: { id }, select: { id: true, eventId: true, authorId: true, title: true } });
}

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`idea-back:${me}`, 60, 60 * 60 * 1000);
  if (rl) return rl;

  const idea = await loadIdea(params.id);
  if (!idea) return fail("Idea not found", 404);
  if (idea.authorId === me) return fail("You can't back your own idea. You're already on it.", 409);

  const joined = await prisma.eventParticipant.findUnique({ where: { eventId_userId: { eventId: idea.eventId, userId: me } } });
  if (!joined) return fail("Join the event to back an idea.", 403);

  const existing = await prisma.ideaBacker.findUnique({ where: { ideaId_userId: { ideaId: idea.id, userId: me } } });
  if (!existing) {
    await prisma.ideaBacker.create({ data: { ideaId: idea.id, userId: me } });
    const user = await prisma.user.findUnique({ where: { id: me }, select: { name: true } });
    await createNotification({
      userId: idea.authorId,
      type: "EVENT_UPDATE",
      title: `${user?.name ?? "Someone"} wants to build your idea`,
      body: idea.title,
      link: `/events/${idea.eventId}`,
    });
  }
  await broadcastIdeaUpdate(idea.eventId);
  return NextResponse.json({ success: true });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const idea = await loadIdea(params.id);
  if (!idea) return fail("Idea not found", 404);

  await prisma.ideaBacker.deleteMany({ where: { ideaId: idea.id, userId: me } });
  await broadcastIdeaUpdate(idea.eventId);
  return NextResponse.json({ success: true });
}
