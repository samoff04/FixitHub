import { prisma } from "./db";
import { emitToUsers } from "./socket-server";

/** Tell everyone registered for the event that its idea board changed. */
export async function broadcastIdeaUpdate(eventId: string) {
  const people = await prisma.eventParticipant.findMany({ where: { eventId }, select: { userId: true }, take: 500 });
  emitToUsers(people.map((p) => p.userId), "idea:update", { eventId });
}
