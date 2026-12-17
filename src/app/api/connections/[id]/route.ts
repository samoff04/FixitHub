import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createNotification, emitConnectionChange } from "@/lib/notifications";
import { fail, readJson, requireUser } from "@/lib/api-helpers";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const { action } = await readJson(req);
  if (!["accept", "decline"].includes(action)) return fail("Invalid action");

  const request = await prisma.connectionRequest.findUnique({ where: { id: params.id } });
  if (!request || request.receiverId !== me) return fail("Request not found", 404);
  if (request.status !== "PENDING") return fail("Request already handled", 409);

  if (action === "decline") {
    await prisma.connectionRequest.update({ where: { id: params.id }, data: { status: "DECLINED", respondedAt: new Date() } });
    emitConnectionChange(me, request.senderId);
    return NextResponse.json({ status: "DECLINED" });
  }

  const [a, b] = [request.senderId, request.receiverId].sort();
  await prisma.$transaction([
    prisma.connectionRequest.update({ where: { id: params.id }, data: { status: "ACCEPTED", respondedAt: new Date() } }),
    prisma.connection.upsert({ where: { userAId_userBId: { userAId: a, userBId: b } }, create: { userAId: a, userBId: b }, update: {} }),
  ]);
  const receiver = await prisma.user.findUnique({ where: { id: me }, select: { name: true } });
  await createNotification({ userId: request.senderId, type: "CONNECTION_ACCEPTED", title: "Connection accepted", body: `${receiver?.name} accepted your connection request`, link: `/profile/${me}` });
  emitConnectionChange(me, request.senderId);
  return NextResponse.json({ status: "ACCEPTED" });
}

/**
 * DELETE on a pending request I sent → cancel it.
 * DELETE with ?user=<id> semantic is exposed via /api/connections/<userId> → remove an existing connection.
 */
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const request = await prisma.connectionRequest.findUnique({ where: { id: params.id } });
  if (request) {
    if (request.senderId !== me) return fail("Request not found", 404);
    if (request.status !== "PENDING") return fail("Request already handled", 409);
    await prisma.connectionRequest.update({ where: { id: params.id }, data: { status: "CANCELED", respondedAt: new Date() } });
    emitConnectionChange(me, request.receiverId);
    return NextResponse.json({ status: "CANCELED" });
  }

  // Otherwise treat the id as another user's id and remove the connection.
  const [a, b] = [me, params.id].sort();
  const existing = await prisma.connection.findUnique({ where: { userAId_userBId: { userAId: a, userBId: b } } });
  if (!existing) return fail("Not found", 404);
  await prisma.connection.delete({ where: { id: existing.id } });
  emitConnectionChange(me, params.id);
  return NextResponse.json({ status: "REMOVED" });
}
