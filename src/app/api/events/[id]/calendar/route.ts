import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, requireUser } from "@/lib/api-helpers";
import { buildIcs } from "@/lib/ics";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const event = await prisma.event.findUnique({ where: { id: params.id } });
  if (!event) return fail("Event not found", 404);

  const ics = buildIcs({
    uid: `${event.id}@fixithub`,
    title: event.title,
    description: event.description,
    location: event.isOnline ? "Online" : event.location ?? "",
    start: event.startDate,
    end: event.endDate,
  });

  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.id}.ics"`,
    },
  });
}
