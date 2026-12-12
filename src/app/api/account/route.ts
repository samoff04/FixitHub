import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { fail, readJson, requireUser, limited } from "@/lib/api-helpers";

/** Delete my account. Requires the password; refuses while I lead a team that still has other members. */
export async function DELETE(req: Request) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`acct-del:${me}`, 5, 15 * 60 * 1000);
  if (rl) return rl;

  const { password } = await readJson(req);
  const user = await prisma.user.findUnique({ where: { id: me } });
  if (!user || typeof password !== "string" || !(await bcrypt.compare(password, user.passwordHash))) {
    return fail("Password is incorrect", 403);
  }

  const ledWithOthers = await prisma.team.findFirst({
    where: { leaderId: me, members: { some: { userId: { not: me } } } },
    select: { name: true },
  });
  if (ledWithOthers) return fail(`Transfer or delete "${ledWithOthers.name}" first — it still has members`, 409);

  await prisma.user.delete({ where: { id: me } });
  return NextResponse.json({ success: true });
}
