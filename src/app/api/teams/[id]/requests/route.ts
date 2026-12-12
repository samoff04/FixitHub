import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { teamRequestSchema } from "@/lib/validations";
import { fail, readJson, requireUser, limited } from "@/lib/api-helpers";
import { miniUserSelect, publicUserSelect } from "@/lib/public-user";
import { createNotification } from "@/lib/notifications";
import { emitToUser } from "@/lib/socket-server";
import { computeTeamFit, toTeamNeeds } from "@/lib/matching";
import { teamInclude } from "@/lib/team-view";

/** Leader view: pending applications + outstanding invites, each with a fit score. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const team = await prisma.team.findUnique({ where: { id: params.id }, include: teamInclude });
  if (!team) return fail("Team not found", 404);
  if (team.leaderId !== me) return fail("Only the team leader can see requests", 403);

  const rows = await prisma.teamRequest.findMany({
    where: { teamId: team.id, status: "PENDING" },
    include: { user: { select: publicUserSelect } },
    orderBy: { createdAt: "desc" },
  });
  const needs = toTeamNeeds(team as any);
  const withFit = rows.map((r) => ({ ...r, fit: computeTeamFit(r.user as any, needs) }));
  return NextResponse.json({
    applications: withFit.filter((r) => r.kind === "APPLICATION").sort((a, b) => b.fit.score - a.fit.score),
    invites: withFit.filter((r) => r.kind === "INVITE"),
  });
}

/**
 * POST without userId  → I apply to join (needs leader approval).
 * POST with userId     → leader invites that person.
 */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`team-request:${me}`, 20, 60 * 60 * 1000);
  if (rl) return rl;

  const parsed = teamRequestSchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  const { userId: inviteeId, message } = parsed.data;

  const team = await prisma.team.findUnique({
    where: { id: params.id },
    include: { members: { select: { userId: true } }, event: { select: { id: true, maxTeamSize: true, endDate: true } } },
  });
  if (!team) return fail("Team not found", 404);

  const isInvite = !!inviteeId && inviteeId !== me;
  const subjectId = isInvite ? inviteeId! : me;

  if (isInvite && team.leaderId !== me) return fail("Only the team leader can send invites", 403);
  if (!isInvite && team.leaderId === me) return fail("You already lead this team", 400);
  if (team.members.some((m) => m.userId === subjectId)) return fail(isInvite ? "They're already on the team" : "You're already on this team", 409);
  if (!isInvite && !team.isOpen) return fail("This team isn't accepting applications right now", 409);

  const cap = team.event ? Math.min(team.maxMembers, team.event.maxTeamSize) : team.maxMembers;
  if (team.members.length >= cap) return fail("This team is full", 409);
  if (team.event && team.event.endDate < new Date()) return fail("This event has already ended", 409);

  if (team.eventId) {
    const other = await prisma.teamMember.findFirst({
      where: { userId: subjectId, team: { eventId: team.eventId } },
      select: { team: { select: { name: true } } },
    });
    if (other) return fail(isInvite ? "They're already on a team for this event" : `You're already on "${other.team.name}" for this event`, 409);
  }
  if (isInvite) {
    const exists = await prisma.user.findUnique({ where: { id: subjectId }, select: { id: true } });
    if (!exists) return fail("User not found", 404);
  }

  const existing = await prisma.teamRequest.findUnique({ where: { teamId_userId: { teamId: team.id, userId: subjectId } } });
  if (existing?.status === "PENDING") {
    // If they applied and the leader invites (or vice-versa) the intent is mutual → just join.
    if ((existing.kind === "APPLICATION") === isInvite) {
      const { acceptTeamRequest } = await import("@/lib/team-requests");
      const out = await acceptTeamRequest(existing.id, isInvite ? me : subjectId, "mutual");
      return NextResponse.json({ request: out, joined: true });
    }
    return fail(isInvite ? "You've already invited them" : "You've already applied", 409);
  }

  const kind = isInvite ? "INVITE" : "APPLICATION";
  const request = existing
    ? await prisma.teamRequest.update({ where: { id: existing.id }, data: { kind, status: "PENDING", message, respondedAt: null, createdAt: new Date() } })
    : await prisma.teamRequest.create({ data: { teamId: team.id, userId: subjectId, kind, message } });

  const who = await prisma.user.findUnique({ where: { id: me }, select: { name: true } });
  if (isInvite) {
    await createNotification({
      userId: subjectId,
      type: "TEAM_INVITE",
      title: "You've been invited to a team",
      body: `${who?.name} invited you to join "${team.name}"`,
      link: `/teams/${team.id}`,
    });
    emitToUser(subjectId, "request:update", { teamId: team.id });
  } else {
    await createNotification({
      userId: team.leaderId,
      type: "TEAM_REQUEST",
      title: "New request to join",
      body: `${who?.name} wants to join "${team.name}"`,
      link: `/teams/${team.id}`,
    });
    emitToUser(team.leaderId, "request:update", { teamId: team.id });
  }
  return NextResponse.json({ request }, { status: 201 });
}
