import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, requireUser } from "@/lib/api-helpers";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const targetId = params.id === "me" ? me : params.id;

  if (targetId !== me) {
    const settings = await prisma.userSettings.findUnique({ where: { userId: targetId }, select: { profileVisibility: true } });
    if (settings?.profileVisibility === "private") return fail("This profile is private", 403);
  }

  const rows = await prisma.endorsement.findMany({ where: { toId: targetId }, select: { trait: true, fromId: true, teamId: true } });
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.trait, (counts.get(r.trait) ?? 0) + 1);

  return NextResponse.json({
    traits: [...counts.entries()].map(([trait, count]) => ({ trait, count })).sort((a, b) => b.count - a.count),
    endorsers: new Set(rows.map((r) => r.fromId)).size,
    teams: new Set(rows.map((r) => r.teamId)).size,
  });
}
