import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { eventSchema } from "@/lib/validations";
import { fail, readJson, requireUser, limited } from "@/lib/api-helpers";

export async function GET(req: Request) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const type = searchParams.get("type") ?? undefined;
  const upcoming = searchParams.get("upcoming") === "true";

  const events = await prisma.event.findMany({
    where: {
      ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
      ...(type ? { type } : {}),
      ...(upcoming ? { endDate: { gte: new Date() } } : {}),
    },
    include: {
      organizer: { select: { id: true, name: true } },
      participants: { where: { userId: me }, select: { lookingForTeam: true } },
      _count: { select: { participants: true, teams: true } },
    },
    orderBy: { startDate: "asc" },
    take: 60,
  });

  const withState = await Promise.all(
    events.map(async (e) => {
      const { participants, ...rest } = e;
      const myTeam = participants.length
        ? await prisma.team.findFirst({ where: { eventId: e.id, members: { some: { userId: me } } }, select: { id: true, name: true } })
        : null;
      const seeking = await prisma.eventParticipant.count({ where: { eventId: e.id, lookingForTeam: true } });
      return { ...rest, isJoined: participants.length > 0, myTeam, seekingCount: seeking };
    })
  );
  return NextResponse.json({ events: withState });
}

export async function POST(req: Request) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`event-create:${me}`, 10, 60 * 60 * 1000);
  if (rl) return rl;

  const parsed = eventSchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });

  const { startDate, endDate, ...rest } = parsed.data;
  if (isNaN(+new Date(startDate)) || isNaN(+new Date(endDate))) return fail("Enter valid dates");
  if (new Date(endDate) <= new Date(startDate)) return fail("End date must be after start date");

  const event = await prisma.event.create({
    data: { ...rest, startDate: new Date(startDate), endDate: new Date(endDate), organizerId: me },
    include: { organizer: { select: { id: true, name: true } } },
  });
  return NextResponse.json({ event }, { status: 201 });
}
