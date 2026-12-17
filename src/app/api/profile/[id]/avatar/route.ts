import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, limited, requireUser } from "@/lib/api-helpers";

const MAX_BYTES = 400 * 1024;

function detectMime(bytes: Uint8Array): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  const riff = String.fromCharCode(...bytes.slice(0, 4));
  const webp = String.fromCharCode(...bytes.slice(8, 12));
  if (riff === "RIFF" && webp === "WEBP") return "image/webp";
  return null;
}

function ownerOnly(me: string, id: string) {
  return id === "me" || id === me;
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  if (!ownerOnly(me, params.id)) return fail("Forbidden", 403);
  const rl = limited(`avatar:${me}`, 12, 60 * 60 * 1000);
  if (rl) return rl;

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) return fail("That image is too large. Choose one under 400 KB.", 413);

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0) return fail("No image received");
  if (bytes.length > MAX_BYTES) return fail("That image is too large. Choose one under 400 KB.", 413);

  const mime = detectMime(bytes);
  if (!mime) return fail("Upload a JPEG, PNG or WebP image.", 415);

  await prisma.userAvatar.upsert({
    where: { userId: me },
    create: { userId: me, data: bytes, mime },
    update: { data: bytes, mime },
  });
  const avatarUrl = `/api/avatar/${me}?v=${Date.now()}`;
  await prisma.user.update({ where: { id: me }, data: { avatarUrl } });
  return NextResponse.json({ avatarUrl });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  if (!ownerOnly(me, params.id)) return fail("Forbidden", 403);

  await prisma.userAvatar.deleteMany({ where: { userId: me } });
  await prisma.user.update({ where: { id: me }, data: { avatarUrl: null } });
  return NextResponse.json({ success: true });
}
