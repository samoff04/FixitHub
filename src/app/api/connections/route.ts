import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { connectionRequestSchema } from "@/lib/validations";
import { createNotification, emitConnectionChange } from "@/lib/notifications";
import { fail, readJson, requireUser, limited } from "@/lib/api-helpers";
import { miniUserSelect } from "@/lib/public-user";

export async function GET() {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const [incoming, outgoing, connections] = await Promise.all([
    prisma.connectionRequest.findMany({ where: { receiverId: me, status: "PENDING" }, include: { sender: { select: miniUserSelect } }, orderBy: { createdAt: "desc" } }),
    prisma.connectionRequest.findMany({ where: { senderId: me, status: "PENDING" }, include: { receiver: { select: miniUserSelect } }, orderBy: { createdAt: "desc" } }),
    prisma.connection.findMany({
      where: { OR: [{ userAId: me }, { userBId: me }] },
      include: {
        userA: { select: { ...miniUserSelect, roles: true, bio: true } },
        userB: { select: { ...miniUserSelect, roles: true, bio: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return NextResponse.json({ incoming, outgoing, connections: connections.map((c) => (c.userAId === me ? c.userB : c.userA)) });
}

export async function POST(req: Request) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`conn:${me}`, 30, 60 * 60 * 1000);
  if (rl) return rl;

  const parsed = connectionRequestSchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  const { receiverId, message } = parsed.data;
  if (receiverId === me) return fail("You can't connect with yourself");

  const target = await prisma.user.findUnique({ where: { id: receiverId }, select: { id: true, settings: { select: { profileVisibility: true } } } });
  if (!target || target.settings?.profileVisibility === "private") return fail("User not found", 404);

  const [a, b] = [me, receiverId].sort();
  if (await prisma.connection.findUnique({ where: { userAId_userBId: { userAId: a, userBId: b } } })) return fail("Already connected", 409);

  const meUser = await prisma.user.findUnique({ where: { id: me }, select: { name: true } });

  // They already asked me → accepting is the natural outcome.
  const reverse = await prisma.connectionRequest.findUnique({ where: { senderId_receiverId: { senderId: receiverId, receiverId: me } } });
  if (reverse?.status === "PENDING") {
    await prisma.$transaction([
      prisma.connectionRequest.update({ where: { id: reverse.id }, data: { status: "ACCEPTED", respondedAt: new Date() } }),
      prisma.connection.create({ data: { userAId: a, userBId: b } }),
    ]);
    await createNotification({ userId: receiverId, type: "CONNECTION_ACCEPTED", title: "Connection accepted", body: `${meUser?.name} accepted your connection request`, link: `/profile/${me}` });
    emitConnectionChange(me, receiverId);
    return NextResponse.json({ connected: true });
  }

  const mine = await prisma.connectionRequest.findUnique({ where: { senderId_receiverId: { senderId: me, receiverId } } });
  if (mine?.status === "PENDING") return fail("Request already sent", 409);
  // Re-requesting after a decline is allowed, but not more than once a day.
  if (mine?.respondedAt && Date.now() - +mine.respondedAt < 24 * 3600 * 1000) return fail("Please wait a day before asking again", 429);

  const request = mine
    ? await prisma.connectionRequest.update({ where: { id: mine.id }, data: { status: "PENDING", message, respondedAt: null, createdAt: new Date() } })
    : await prisma.connectionRequest.create({ data: { senderId: me, receiverId, message } });

  await createNotification({ userId: receiverId, type: "CONNECTION_REQUEST", title: "New connection request", body: `${meUser?.name} wants to connect with you`, link: `/network` });
  emitConnectionChange(me, receiverId);
  return NextResponse.json({ request }, { status: 201 });
}
