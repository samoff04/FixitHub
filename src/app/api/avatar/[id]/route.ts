import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, requireUser } from "@/lib/api-helpers";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const avatar = await prisma.userAvatar.findUnique({ where: { userId: params.id } });
  if (!avatar) return fail("No photo", 404);

  return new NextResponse(new Uint8Array(avatar.data), {
    headers: {
      "Content-Type": avatar.mime,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
