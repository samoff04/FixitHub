import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ideaSchema } from "@/lib/validations";
import { fail, limited, readJson, requireUser } from "@/lib/api-helpers";
import { miniUserSelect } from "@/lib/public-user";
import { broadcastIdeaUpdate } from "@/lib/ideas";

const MAX_IDEAS_PER_USER = 3;

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const ideas = await prisma.idea.findMany({
    where: { eventId: params.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      author: { select: miniUserSelect },
      backers: {
        orderBy: { createdAt: "asc" },
        select: { userId: true, user: { select: { ...miniUserSelect, roles: true } } },
      },
    },
  });

  const shaped = ideas
    .map((idea) => ({
      id: idea.id,
      title: idea.title,
      pitch: idea.pitch,
      neededRoles: idea.neededRoles,
      createdAt: idea.createdAt,
      author: idea.author,
      isMine: idea.authorId === me,
      backed: idea.backers.some((b) => b.userId === me),
      backerCount: idea.backers.length,
      backers: idea.backers.slice(0, 6).map((b) => b.user),
      backerRoles: [...new Set(idea.backers.flatMap((b) => b.user.roles))],
    }))
    .sort((a, b) => b.backerCount - a.backerCount || +new Date(b.createdAt) - +new Date(a.createdAt));

  return NextResponse.json({ ideas: shaped });
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`idea:${me}`, 10, 60 * 60 * 1000);
  if (rl) return rl;

  const parsed = ideaSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Give your idea a title (3+ characters) and a short pitch (10+ characters).");

  const joined = await prisma.eventParticipant.findUnique({ where: { eventId_userId: { eventId: params.id, userId: me } } });
  if (!joined) return fail("Join the event to pitch an idea.", 403);

  const mine = await prisma.idea.count({ where: { eventId: params.id, authorId: me } });
  if (mine >= MAX_IDEAS_PER_USER) return fail(`You can pitch up to ${MAX_IDEAS_PER_USER} ideas per event.`, 409);

  const idea = await prisma.idea.create({ data: { ...parsed.data, eventId: params.id, authorId: me } });
  await broadcastIdeaUpdate(params.id);
  return NextResponse.json({ idea }, { status: 201 });
}
