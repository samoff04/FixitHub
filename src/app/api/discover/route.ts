import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/api-helpers";
import { publicUserSelect } from "@/lib/public-user";
import { computeCompatibility } from "@/lib/matching";

export async function GET(req: Request) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim().slice(0, 60) ?? "";
  const list = (k: string) => searchParams.get(k)?.split(",").filter(Boolean).slice(0, 10) ?? [];
  const skillsFilter = list("skills");
  const rolesFilter = list("roles");
  const goalsFilter = list("goals");
  const availFilter = list("availability");
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = 12;

  const meUser = await prisma.user.findUnique({ where: { id: me }, select: publicUserSelect });
  if (!meUser) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [connections, outgoing, incoming] = await Promise.all([
    prisma.connection.findMany({ where: { OR: [{ userAId: me }, { userBId: me }] } }),
    prisma.connectionRequest.findMany({ where: { senderId: me, status: "PENDING" }, select: { receiverId: true } }),
    prisma.connectionRequest.findMany({ where: { receiverId: me, status: "PENDING" }, select: { senderId: true } }),
  ]);
  const connected = new Set(connections.flatMap((c) => [c.userAId, c.userBId]).filter((id) => id !== me));
  const sent = new Set(outgoing.map((r) => r.receiverId));
  const received = new Set(incoming.map((r) => r.senderId));

  const where = {
    id: { not: me },
    OR: [{ settings: { is: null } }, { settings: { profileVisibility: { not: "private" } } }],
    ...(q
      ? {
          AND: [
            { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { username: { contains: q, mode: "insensitive" as const } }, { bio: { contains: q, mode: "insensitive" as const } }] },
          ],
        }
      : {}),
    ...(skillsFilter.length ? { skills: { some: { skill: { name: { in: skillsFilter } } } } } : {}),
    ...(rolesFilter.length ? { roles: { hasSome: rolesFilter } } : {}),
    ...(goalsFilter.length ? { goals: { hasSome: goalsFilter } } : {}),
    ...(availFilter.length ? { availability: { hasSome: availFilter } } : {}),
  };

  // Score a bounded, recently-active window, then paginate the ranked list.
  const [candidates, total] = await Promise.all([
    prisma.user.findMany({ where, select: publicUserSelect, orderBy: { updatedAt: "desc" }, take: 300 }),
    prisma.user.count({ where }),
  ]);

  const ranked = candidates
    .map((c) => {
      const fit = computeCompatibility(meUser as any, c as any);
      return {
        ...c,
        matchScore: fit.score,
        matchReasons: fit.reasons,
        matchParts: fit.parts,
        connectionStatus: connected.has(c.id) ? "connected" : sent.has(c.id) ? "pending_sent" : received.has(c.id) ? "pending_received" : "none",
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  return NextResponse.json({
    users: ranked.slice((page - 1) * pageSize, page * pageSize),
    total: Math.min(total, ranked.length),
    page,
    pageSize,
  });
}
