import { prisma } from "./db";
import { emitToUsers } from "./socket-server";

export async function teamMemberIds(teamId: string): Promise<string[]> {
  const rows = await prisma.teamMember.findMany({ where: { teamId }, select: { userId: true } });
  return rows.map((r) => r.userId);
}

/** Tell every member that the team's board changed. */
export async function broadcastTaskUpdate(teamId: string) {
  emitToUsers(await teamMemberIds(teamId), "task:update", { teamId });
}
