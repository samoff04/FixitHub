import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { eventUpdateSchema } from "@/lib/validations";
import { fail, readJson, requireUser } from "@/lib/api-helpers";
import { miniUserSelect } from "@/lib/public-user";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const event = await prisma.event.findUnique({
    where: { id: params.id },
    include: {
      organizer: { select: { id: true, name: true } },
      teams: { include: { members: { include: { user: { select: miniUserSelect } } } } },
      _count: { select: { participants: true, teams: true } },
    },
  });
  if (!event) return fail("Event not found", 404);

  const [mine, seeking] = await Promise.all([
    prisma.eventParticipant.findUnique({ where: { eventId_userId: { eventId: event.id, userId: me } } }),
    prisma.eventParticipant.count({ where: { eventId: event.id, lookingForTeam: true } }),
  ]);
  const myTeam = event.teams.find((t) => t.members.some((m) => m.userId === me)) ?? null;
  return NextResponse.json({
    event: {
      ...event,
      isJoined: !!mine,
      lookingForTeam: mine?.lookingForTeam ?? false,
      note: mine?.note ?? null,
      myTeamId: myTeam?.id ?? null,
      iLead: event.teams.some((t) => t.leaderId === me),
      seekingCount: seeking,
      isOrganizer: event.organizerId === me,
    },
  });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const event = await prisma.event.findUnique({ where: { id: params.id } });
  if (!event) return fail("Event not found", 404);
  if (event.organizerId !== me) return fail("Only the organizer can edit this event", 403);

  const parsed = eventUpdateSchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  const { startDate, endDate, ...rest } = parsed.data;

  const start = startDate ? new Date(startDate) : event.startDate;
  const end = endDate ? new Date(endDate) : event.endDate;
  if (isNaN(+start) || isNaN(+end) || end <= start) return fail("End date must be after start date");

  const updated = await prisma.event.update({ where: { id: params.id }, data: { ...rest, startDate: start, endDate: end } });
  return NextResponse.json({ event: updated });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const event = await prisma.event.findUnique({ where: { id: params.id } });
  if (!event) return fail("Event not found", 404);
  if (event.organizerId !== me) return fail("Only the organizer can delete this event", 403);
  await prisma.event.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
