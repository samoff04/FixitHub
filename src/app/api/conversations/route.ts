import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, readJson, requireUser } from "@/lib/api-helpers";
import { miniUserSelect } from "@/lib/public-user";
import { ensureTeamConversation } from "@/lib/team-service";

const convoInclude = {
  participants: { include: { user: { select: miniUserSelect } } },
  team: { select: { id: true, name: true, event: { select: { title: true } } } },
} as const;

export async function GET() {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const rows = await prisma.conversationParticipant.findMany({
    where: { userId: me },
    include: {
      conversation: { include: { ...convoInclude, messages: { orderBy: { createdAt: "desc" }, take: 1 } } },
    },
    orderBy: { conversation: { updatedAt: "desc" } },
  });

  const conversations = await Promise.all(
    rows.map(async (row) => {
      const unreadCount = await prisma.message.count({
        where: { conversationId: row.conversationId, senderId: { not: me }, createdAt: { gt: row.lastReadAt ?? new Date(0) } },
      });
      return { ...row.conversation, lastMessage: row.conversation.messages[0] ?? null, unreadCount };
    })
  );
  return NextResponse.json({ conversations });
}

export async function POST(req: Request) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const { targetUserId, teamId } = await readJson(req);

  if (teamId) {
    const membership = await prisma.teamMember.findUnique({ where: { teamId_userId: { teamId, userId: me } } });
    if (!membership) return fail("Only team members can open the team chat", 403);
    const convo = await ensureTeamConversation(teamId);
    await prisma.conversationParticipant.upsert({
      where: { conversationId_userId: { conversationId: convo.id, userId: me } },
      create: { conversationId: convo.id, userId: me },
      update: {},
    });
    const conversation = await prisma.conversation.findUnique({ where: { id: convo.id }, include: convoInclude });
    return NextResponse.json({ conversation });
  }

  if (!targetUserId || typeof targetUserId !== "string") return fail("targetUserId or teamId required");
  if (targetUserId === me) return fail("You can't message yourself");

  const [a, b] = [me, targetUserId].sort();
  const connected = await prisma.connection.findUnique({ where: { userAId_userBId: { userAId: a, userBId: b } } });
  if (!connected) return fail("Connect with this person before messaging them", 403);

  const existing = await prisma.conversation.findFirst({
    where: { isGroup: false, teamId: null, AND: [{ participants: { some: { userId: me } } }, { participants: { some: { userId: targetUserId } } }] },
    include: convoInclude,
  });
  if (existing) return NextResponse.json({ conversation: existing });

  const conversation = await prisma.conversation.create({
    data: { isGroup: false, participants: { create: [{ userId: me }, { userId: targetUserId }] } },
    include: convoInclude,
  });
  return NextResponse.json({ conversation }, { status: 201 });
}
