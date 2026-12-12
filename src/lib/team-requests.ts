import { prisma } from "./db";
import { addMemberToTeam, ServiceError } from "./team-service";
import { createNotification } from "./notifications";
import { emitToUser } from "./socket-server";

/**
 * Accept a pending request. `actorId` must be the person allowed to decide:
 *  - APPLICATION → the team leader
 *  - INVITE      → the invited user
 * `mutual` skips that check (both sides asked for each other).
 */
export async function acceptTeamRequest(requestId: string, actorId: string, mode: "normal" | "mutual" = "normal") {
  const req = await prisma.teamRequest.findUnique({ where: { id: requestId }, include: { team: true } });
  if (!req) throw new ServiceError("Request not found", 404);
  if (req.status !== "PENDING") throw new ServiceError("This request was already handled", 409);

  if (mode === "normal") {
    const allowed = req.kind === "APPLICATION" ? req.team.leaderId === actorId : req.userId === actorId;
    if (!allowed) throw new ServiceError("You can't decide on this request", 403);
  }

  await addMemberToTeam(req.teamId, req.userId); // throws if full / already on another team / ended

  const updated = await prisma.teamRequest.update({
    where: { id: requestId },
    data: { status: "ACCEPTED", respondedAt: new Date() },
  });

  const [actor, user] = await Promise.all([
    prisma.user.findUnique({ where: { id: actorId }, select: { name: true } }),
    prisma.user.findUnique({ where: { id: req.userId }, select: { name: true } }),
  ]);
  if (req.kind === "APPLICATION") {
    await createNotification({
      userId: req.userId,
      type: "TEAM_DECISION",
      title: "You're in!",
      body: `${actor?.name ?? "The leader"} accepted you into "${req.team.name}"`,
      link: `/teams/${req.teamId}`,
    });
  } else {
    await createNotification({
      userId: req.team.leaderId,
      type: "TEAM_DECISION",
      title: "Invite accepted",
      body: `${user?.name ?? "Someone"} joined "${req.team.name}"`,
      link: `/teams/${req.teamId}`,
    });
  }
  emitToUser(req.team.leaderId, "request:update", { teamId: req.teamId });
  emitToUser(req.userId, "request:update", { teamId: req.teamId });
  return updated;
}
