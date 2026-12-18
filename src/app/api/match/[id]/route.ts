import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, requireUser } from "@/lib/api-helpers";
import { publicUserSelect } from "@/lib/public-user";
import { computeCompatibility } from "@/lib/matching";

/** Score breakdown between the signed-in user and another profile. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  if (params.id === me) return fail("That's you.", 400);

  const [a, b] = await Promise.all([
    prisma.user.findUnique({ where: { id: me }, select: publicUserSelect }),
    prisma.user.findUnique({ where: { id: params.id }, select: publicUserSelect }),
  ]);
  if (!a || !b) return fail("Not found", 404);

  const fit = computeCompatibility(a as any, b as any);
  return NextResponse.json({ score: fit.score, reasons: fit.reasons, parts: fit.parts });
}
