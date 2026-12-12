import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { messageSchema } from "@/lib/validations";
import { emitToConversation, emitToUser } from "@/lib/socket-server";
import { createNotification } from "@/lib/notifications";
import { limited, readJson } from "@/lib/api-helpers";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  const meId = (session?.user as any)?.id;
  if (!meId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const membership = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId: params.id, userId: meId } },
  });
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor");

  const messages = await prisma.message.findMany({
    where: { conversationId: params.id },
    orderBy: { createdAt: "desc" },
    take: 30,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
  });

  await prisma.conversationParticipant.update({
    where: { conversationId_userId: { conversationId: params.id, userId: meId } },
    data: { lastReadAt: new Date() },
  });

  return NextResponse.json({ messages: messages.reverse(), nextCursor: messages.length === 30 ? messages[0]?.id : null });
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  const meId = (session?.user as any)?.id;
  if (!meId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = limited(`msg:${meId}`, 40, 60 * 1000);
  if (rl) return rl;

  const membership = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId: params.id, userId: meId } },
  });
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await readJson(req);
  const parsed = messageSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });

  const [message] = await prisma.$transaction([
    prisma.message.create({
      data: { conversationId: params.id, senderId: meId, content: parsed.data.content.trim() },
      include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
    }),
    prisma.conversation.update({ where: { id: params.id }, data: { updatedAt: new Date() } }),
  ]);

  emitToConversation(params.id, "message:new", message);

  const [others, convo] = await Promise.all([
    prisma.conversationParticipant.findMany({ where: { conversationId: params.id, userId: { not: meId } } }),
    prisma.conversation.findUnique({ where: { id: params.id }, select: { isGroup: true, team: { select: { name: true } } } }),
  ]);
  const label = convo?.team?.name ?? message.sender.name;
  for (const p of others) {
    emitToUser(p.userId, "conversation:updated", { conversationId: params.id, message });
    // One unread MESSAGE notification per conversation, not one per message.
    const already = await prisma.notification.findFirst({
      where: { userId: p.userId, type: "MESSAGE", isRead: false, link: "/messages?c=" + params.id },
      select: { id: true },
    });
    if (!already) {
      await createNotification({
        userId: p.userId,
        type: "MESSAGE",
        title: convo?.team ? `New message in ${label}` : `New message from ${label}`,
        body: parsed.data.content.slice(0, 90),
        link: "/messages?c=" + params.id,
      });
    }
  }

  return NextResponse.json({ message }, { status: 201 });
}
