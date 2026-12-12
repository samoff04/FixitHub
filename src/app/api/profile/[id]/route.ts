import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { profileUpdateSchema } from "@/lib/validations";
import { publicUserSelect } from "@/lib/public-user";

async function resolveId(id: string, sessionUserId?: string) {
  if (id === "me") {
    if (!sessionUserId) return null;
    return sessionUserId;
  }
  return id;
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Please sign in to continue" }, { status: 401 });
  const targetId = await resolveId(params.id, (session?.user as any)?.id);
  if (!targetId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const isSelf = (session?.user as any)?.id === targetId;
  const user = await prisma.user.findUnique({
    where: { id: targetId },
    select: {
      ...publicUserSelect,
      timezone: true,
      lastSeenAt: true,
      createdAt: true,
      settings: { select: { profileVisibility: true, showAvailability: true } },
      // Email is only ever returned to the owner.
      ...(isSelf ? { email: true } : {}),
    },
  });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const vis = user.settings?.profileVisibility ?? "public";
  let connected = false;
  if (!isSelf && session) {
    const [a, b] = [(session.user as any).id as string, user.id].sort();
    connected = !!(await prisma.connection.findUnique({ where: { userAId_userBId: { userAId: a, userBId: b } } }));
  }
  if (!isSelf && (vis === "private" || (vis === "connections" && !connected))) {
    return NextResponse.json({ error: vis === "private" ? "This profile is private" : "Only connections can view this profile" }, { status: 403 });
  }

  let connectionStatus: "none" | "pending_sent" | "pending_received" | "connected" = "none";
  if (session && !isSelf) {
    const meId = (session.user as any).id;
    const connection = await prisma.connection.findFirst({
      where: { OR: [{ userAId: meId, userBId: user.id }, { userAId: user.id, userBId: meId }] },
    });
    if (connection) connectionStatus = "connected";
    else {
      const sent = await prisma.connectionRequest.findFirst({
        where: { senderId: meId, receiverId: user.id, status: "PENDING" },
      });
      const received = await prisma.connectionRequest.findFirst({
        where: { senderId: user.id, receiverId: meId, status: "PENDING" },
      });
      if (sent) connectionStatus = "pending_sent";
      else if (received) connectionStatus = "pending_received";
    }
  }

  const hideAvail = !isSelf && user.settings?.showAvailability === false;
  return NextResponse.json({
    user: { ...user, ...(hideAvail ? { availability: [], timezone: null } : {}), settings: isSelf ? user.settings : undefined, connectionStatus, isSelf },
  });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  const meId = (session?.user as any)?.id;
  if (!meId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (params.id !== "me" && params.id !== meId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }
  const { skills, ...rest } = parsed.data;

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({ where: { id: meId }, data: { ...rest, ...(rest.avatarUrl === "" ? { avatarUrl: null } : {}) } });

    if (skills) {
      await tx.userSkill.deleteMany({ where: { userId: meId } });
      const seen = new Set<string>();
      for (const s of skills) {
        const name = s.name.trim();
        if (!name || seen.has(name.toLowerCase())) continue;
        seen.add(name.toLowerCase());
        const skill = await tx.skill.upsert({
          where: { name },
          update: {},
          create: { name },
        });
        await tx.userSkill.create({ data: { userId: meId, skillId: skill.id, level: s.level } });
      }
    }

    return tx.user.findUnique({ where: { id: meId }, select: publicUserSelect });
  });

  return NextResponse.json({ user: updated });
}