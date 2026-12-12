import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { teamRequestDecisionSchema } from "@/lib/validations";
import { fail, readJson, requireUser } from "@/lib/api-helpers";
import { acceptTeamRequest } from "@/lib/team-requests";
import { ServiceError } from "@/lib/team-service";
import { createNotification } from "@/lib/notifications";
import { emitToUser } from "@/lib/socket-server";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const parsed = teamRequestDecisionSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid action");
  const { action } = parsed.data;

  try {
    if (action === "accept") {
      const request = await acceptTeamRequest(params.id, me);
      return NextResponse.json({ request });
    }

    const r = await prisma.teamRequest.findUnique({ where: { id: params.id }, include: { team: true } });
    if (!r) return fail("Request not found", 404);
    if (r.status !== "PENDING") return fail("This request was already handled", 409);

    // decline: leader declines applications / invitee declines invites. cancel: the sender withdraws.
    const canDecline = r.kind === "APPLICATION" ? r.team.leaderId === me : r.userId === me;
    const canCancel = r.kind === "APPLICATION" ? r.userId === me : r.team.leaderId === me;
    if (action === "decline" && !canDecline) return fail("You can't decline this request", 403);
    if (action === "cancel" && !canCancel) return fail("You can't cancel this request", 403);

    const status = action === "decline" ? "DECLINED" : "CANCELED";
    const request = await prisma.teamRequest.update({ where: { id: r.id }, data: { status, respondedAt: new Date() } });

    if (action === "decline") {
      const notifyId = r.kind === "APPLICATION" ? r.userId : r.team.leaderId;
      await createNotification({
        userId: notifyId,
        type: "TEAM_DECISION",
        title: r.kind === "APPLICATION" ? "Request declined" : "Invite declined",
        body: r.kind === "APPLICATION" ? `Your request to join "${r.team.name}" wasn't accepted` : `An invite to "${r.team.name}" was declined`,
        link: `/teams/${r.teamId}`,
      });
    }
    emitToUser(r.team.leaderId, "request:update", { teamId: r.teamId });
    emitToUser(r.userId, "request:update", { teamId: r.teamId });
    return NextResponse.json({ request });
  } catch (e) {
    if (e instanceof ServiceError) return fail(e.message, e.status);
    console.error(e);
    return fail("Something went wrong", 500);
  }
}
