import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { limited, requireUser } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

/** Everything FixitHub stores about the signed-in user, as a downloadable JSON file. */
export async function GET() {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`acct-export:${me}`, 5, 60 * 60 * 1000);
  if (rl) return rl;

  const user = await prisma.user.findUnique({
    where: { id: me },
    select: {
      id: true,
      email: true,
      username: true,
      name: true,
      avatarUrl: true,
      bio: true,
      college: true,
      gradYear: true,
      timezone: true,
      goals: true,
      roles: true,
      availability: true,
      createdAt: true,
      skills: { select: { skill: { select: { name: true } } } },
      settings: true,
      teamMemberships: { select: { joinedAt: true, team: { select: { id: true, name: true, eventId: true } } } },
      eventParticipants: { select: { lookingForTeam: true, note: true, event: { select: { id: true, title: true, startDate: true } } } },
      organizedEvents: { select: { id: true, title: true, startDate: true, endDate: true } },
    },
  });

  const [connections, messages] = await Promise.all([
    prisma.connection.count({ where: { OR: [{ userAId: me }, { userBId: me }] } }),
    prisma.message.count({ where: { senderId: me } }),
  ]);

  const body = {
    exportedAt: new Date().toISOString(),
    profile: user && { ...user, skills: user.skills.map((s) => s.skill.name) },
    totals: { connections, messagesSent: messages },
  };

  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="fixithub-data.json"',
      "Cache-Control": "no-store",
    },
  });
}
