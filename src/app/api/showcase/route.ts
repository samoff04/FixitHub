import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/api-helpers";
import { miniUserSelect } from "@/lib/public-user";

export async function GET(req: Request) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const sort = new URL(req.url).searchParams.get("sort") === "new" ? "new" : "top";
  const rows = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      upvotes: { select: { userId: true } },
      team: {
        select: {
          id: true,
          name: true,
          event: { select: { id: true, title: true } },
          members: { select: { userId: true, user: { select: miniUserSelect } }, take: 8 },
        },
      },
    },
  });

  const projects = rows.map((p) => ({
    id: p.id,
    title: p.title,
    summary: p.summary,
    demoUrl: p.demoUrl,
    repoUrl: p.repoUrl,
    tags: p.tags,
    createdAt: p.createdAt,
    upvoteCount: p.upvotes.length,
    upvoted: p.upvotes.some((u) => u.userId === me),
    isMine: p.team.members.some((m) => m.userId === me),
    team: { id: p.team.id, name: p.team.name, event: p.team.event },
    members: p.team.members.map((m) => m.user),
  }));

  if (sort === "top") projects.sort((a, b) => b.upvoteCount - a.upvoteCount || +new Date(b.createdAt) - +new Date(a.createdAt));
  return NextResponse.json({ projects });
}
