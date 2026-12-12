import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { teamSchema } from "@/lib/validations";
import { fail, readJson, requireUser, limited } from "@/lib/api-helpers";
import { decorateTeams, teamInclude } from "@/lib/team-view";
import { ensureTeamConversation } from "@/lib/team-service";
import { joinUserToConversation } from "@/lib/socket-server";

export async function GET(req: Request) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const { searchParams } = new URL(req.url);
  const eventId = searchParams.get("eventId") ?? undefined;
  const openOnly = searchParams.get("open") === "true";
  const mine = searchParams.get("mine") === "true";
  const q = searchParams.get("q")?.trim();

  const teams = await prisma.team.findMany({
    where: {
      ...(eventId ? { eventId } : {}),
      ...(openOnly ? { isOpen: true } : {}),
      ...(mine ? { members: { some: { userId: me } } } : {}),
      ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
    },
    include: teamInclude,
    orderBy: { createdAt: "desc" },
    take: 60,
  });

  const decorated = await decorateTeams(teams, me);
  // Best fit first when browsing for a team to join.
  if (!mine) decorated.sort((a, b) => (b.fit?.score ?? -1) - (a.fit?.score ?? -1) || +new Date(b.createdAt) - +new Date(a.createdAt));
  return NextResponse.json({ teams: decorated });
}

export async function POST(req: Request) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`team-create:${me}`, 10, 60 * 60 * 1000);
  if (rl) return rl;

  const parsed = teamSchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  const data = parsed.data;

  let maxMembers = data.maxMembers;
  if (data.eventId) {
    const event = await prisma.event.findUnique({ where: { id: data.eventId } });
    if (!event) return fail("That event doesn't exist", 404);
    if (event.endDate < new Date()) return fail("This event has already ended", 409);
    maxMembers = Math.min(maxMembers, event.maxTeamSize);
    const already = await prisma.teamMember.findFirst({
      where: { userId: me, team: { eventId: data.eventId } },
      select: { team: { select: { name: true } } },
    });
    if (already) return fail(`You're already on "${already.team.name}" for this event`, 409);
  }

  const team = await prisma.$transaction(async (tx) => {
    const t = await tx.team.create({
      data: { ...data, maxMembers, leaderId: me, members: { create: { userId: me, role: "LEADER" } } },
    });
    if (data.eventId) {
      await tx.eventParticipant.upsert({
        where: { eventId_userId: { eventId: data.eventId, userId: me } },
        create: { eventId: data.eventId, userId: me, lookingForTeam: false },
        update: { lookingForTeam: false },
      });
    }
    await ensureTeamConversation(t.id, tx);
    return t;
  });
  const convo = await prisma.conversation.findUnique({ where: { teamId: team.id } });
  if (convo) joinUserToConversation(me, convo.id);

  return NextResponse.json({ team }, { status: 201 });
}
