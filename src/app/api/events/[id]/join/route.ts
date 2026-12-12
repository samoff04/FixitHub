import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { eventJoinSchema } from "@/lib/validations";
import { fail, readJson, requireUser } from "@/lib/api-helpers";

async function loadActiveEvent(id: string) {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) return { error: fail("Event not found", 404) };
  if (event.endDate < new Date()) return { error: fail("This event has already ended", 409) };
  return { event };
}

/** Register for an event and say whether you're looking for a team (this feeds matchmaking). */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const { error } = await loadActiveEvent(params.id);
  if (error) return error;

  const parsed = eventJoinSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Note must be under 200 characters");

  const onTeam = await prisma.teamMember.findFirst({ where: { userId: me, team: { eventId: params.id } }, select: { id: true } });
  const participant = await prisma.eventParticipant.upsert({
    where: { eventId_userId: { eventId: params.id, userId: me } },
    create: { eventId: params.id, userId: me, lookingForTeam: onTeam ? false : parsed.data.lookingForTeam ?? true, note: parsed.data.note?.trim() || null },
    update: {},
  });
  return NextResponse.json({ participant }, { status: 201 });
}

/** Update my matchmaking status: toggle "looking for team", edit my note. */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const parsed = eventJoinSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Note must be under 200 characters");

  const mine = await prisma.eventParticipant.findUnique({ where: { eventId_userId: { eventId: params.id, userId: me } } });
  if (!mine) return fail("Join the event first", 409);

  const onTeam = await prisma.teamMember.findFirst({ where: { userId: me, team: { eventId: params.id } }, select: { id: true } });
  if (onTeam && parsed.data.lookingForTeam) return fail("You're already on a team for this event", 409);

  const participant = await prisma.eventParticipant.update({
    where: { id: mine.id },
    data: {
      ...(parsed.data.lookingForTeam !== undefined ? { lookingForTeam: parsed.data.lookingForTeam } : {}),
      ...(parsed.data.note !== undefined ? { note: parsed.data.note?.trim() || null } : {}),
    },
  });
  return NextResponse.json({ participant });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const onTeam = await prisma.teamMember.findFirst({
    where: { userId: me, team: { eventId: params.id } },
    select: { team: { select: { name: true } } },
  });
  if (onTeam) return fail(`Leave "${onTeam.team.name}" before leaving the event`, 409);

  await prisma.eventParticipant.deleteMany({ where: { eventId: params.id, userId: me } });
  await prisma.teamRequest.updateMany({
    where: { userId: me, status: "PENDING", team: { eventId: params.id } },
    data: { status: "CANCELED", respondedAt: new Date() },
  });
  return NextResponse.json({ success: true });
}
