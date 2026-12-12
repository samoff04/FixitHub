import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/api-helpers";

export async function GET(req: Request) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").slice(0, 40);
  const skills = await prisma.skill.findMany({
    where: q ? { name: { contains: q, mode: "insensitive" } } : undefined,
    orderBy: { name: "asc" },
    take: 30,
  });
  return NextResponse.json({ skills });
}
