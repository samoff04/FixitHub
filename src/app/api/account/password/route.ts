import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { passwordChangeSchema } from "@/lib/validations";
import { fail, readJson, requireUser, limited } from "@/lib/api-helpers";

export async function POST(req: Request) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`pw:${me}`, 6, 15 * 60 * 1000);
  if (rl) return rl;

  const parsed = passwordChangeSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("New password must be 8–72 characters");
  const user = await prisma.user.findUnique({ where: { id: me } });
  if (!user || !(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
    return fail("Current password is incorrect", 403);
  }
  await prisma.user.update({ where: { id: me }, data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 10) } });
  return NextResponse.json({ success: true });
}
