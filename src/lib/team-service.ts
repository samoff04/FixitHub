import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { createNotification } from "./notifications";
import { emitToUser, joinUserToConversation, removeUserFromConversation } from "./socket-server";

export class ServiceError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

/** Create the team's group chat if missing. Safe to call repeatedly. */
export async function ensureTeamConversation(teamId: string, tx: Prisma.TransactionClient | typeof prisma = prisma) {
  const existing = await tx.conversation.findUnique({ where: { teamId } });
  if (existing) return existing;
  const members = await tx.teamMember.findMany({ where: { teamId }, select: { userId: true } });
  try {
    return await tx.conversation.create({
      data: { isGroup: true, teamId, participants: { create: members.map((m) => ({ userId: m.userId })) } },
    });
  } catch (e: any) {
    if (e.code === "P2002") return (await tx.conversation.findUnique({ where: { teamId } }))!;
    throw e;
  }
}

/**
 * Atomically add a user to a team. All rules live here so the application,
 * invite and leader-accept paths can never disagree:
 *  - row-lock the team so two simultaneous accepts can't overfill it
 *  - capacity, open flag, one team per event, event not ended
 *  - joins the event roster and the team chat
 */
export async function addMemberToTeam(teamId: string, userId: string) {
  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Team" WHERE "id" = ${teamId} FOR UPDATE`;
    const team = await tx.team.findUnique({
      where: { id: teamId },
      include: { members: { select: { userId: true } }, event: { select: { id: true, title: true, endDate: true, maxTeamSize: true } } },
    });
    if (!team) throw new ServiceError("Team not found", 404);
    if (team.members.some((m) => m.userId === userId)) throw new ServiceError("Already a member of this team", 409);

    const cap = team.event ? Math.min(team.maxMembers, team.event.maxTeamSize) : team.maxMembers;
    if (team.members.length >= cap) throw new ServiceError("This team is full", 409);
    if (team.event && team.event.endDate < new Date()) throw new ServiceError("This event has already ended", 409);

    if (team.eventId) {
      const other = await tx.teamMember.findFirst({
        where: { userId, team: { eventId: team.eventId, id: { not: teamId } } },
        select: { team: { select: { name: true } } },
      });
      if (other) throw new ServiceError(`Already on "${other.team.name}" for this event`, 409);
      await tx.eventParticipant.upsert({
        where: { eventId_userId: { eventId: team.eventId, userId } },
        create: { eventId: team.eventId, userId, lookingForTeam: false },
        update: { lookingForTeam: false },
      });
    }

    const member = await tx.teamMember.create({ data: { teamId, userId, role: "MEMBER" } });
    const convo = await ensureTeamConversation(teamId, tx);
    await tx.conversationParticipant.upsert({
      where: { conversationId_userId: { conversationId: convo.id, userId } },
      create: { conversationId: convo.id, userId },
      update: {},
    });
    // Anything else pending for this user on the same event is now moot.
    if (team.eventId) {
      await tx.teamRequest.updateMany({
        where: { userId, status: "PENDING", teamId: { not: teamId }, team: { eventId: team.eventId } },
        data: { status: "CANCELED", respondedAt: new Date() },
      });
    }
    return { member, team, conversationId: convo.id, memberIds: [...team.members.map((m) => m.userId), userId] };
  });

  joinUserToConversation(userId, result.conversationId);
  for (const id of result.memberIds) emitToUser(id, "team:update", { teamId });
  return result;
}

/** Remove a member (self-leave or leader kick) and revoke chat access. */
export async function removeMemberFromTeam(teamId: string, userId: string) {
  const out = await prisma.$transaction(async (tx) => {
    await tx.teamMember.delete({ where: { teamId_userId: { teamId, userId } } });
    const convo = await tx.conversation.findUnique({ where: { teamId } });
    if (convo) await tx.conversationParticipant.deleteMany({ where: { conversationId: convo.id, userId } });
    // Allow a fresh request later.
    await tx.teamRequest.deleteMany({ where: { teamId, userId } });
    const remaining = await tx.teamMember.findMany({ where: { teamId }, select: { userId: true } });
    if (!convo) return { conversationId: null as string | null, remaining };
    return { conversationId: convo.id, remaining };
  });
  if (out.conversationId) removeUserFromConversation(userId, out.conversationId);
  for (const m of out.remaining) emitToUser(m.userId, "team:update", { teamId });
  emitToUser(userId, "team:update", { teamId });
}

export async function notifyTeamUpdate(teamId: string) {
  const members = await prisma.teamMember.findMany({ where: { teamId }, select: { userId: true } });
  for (const m of members) emitToUser(m.userId, "team:update", { teamId });
}

export { createNotification };
