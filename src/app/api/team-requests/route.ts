import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/api-helpers";
import { miniUserSelect } from "@/lib/public-user";

/** Everything waiting on me: invites to accept, and applications to my teams. */
export async function GET() {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const teamSel = { select: { id: true, name: true, maxMembers: true, event: { select: { id: true, title: true } }, _count: { select: { members: true } } } };
  const [invites, applications, sent] = await Promise.all([
    prisma.teamRequest.findMany({
      where: { userId: me, kind: "INVITE", status: "PENDING" },
      include: { team: teamSel },
      orderBy: { createdAt: "desc" },
    }),
    prisma.teamRequest.findMany({
      where: { kind: "APPLICATION", status: "PENDING", team: { leaderId: me } },
      include: { team: teamSel, user: { select: miniUserSelect } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.teamRequest.findMany({
      where: { userId: me, kind: "APPLICATION", status: "PENDING" },
      include: { team: teamSel },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return NextResponse.json({ invites, applications, sent });
}
