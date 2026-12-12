import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { registerSchema } from "@/lib/validations";
import { limited } from "@/lib/api-helpers";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rl = limited(`register:${ip}`, 10, 60 * 60 * 1000);
  if (rl) return rl;
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const { name, username, email, password } = parsed.data;

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: email.toLowerCase().trim() }, { username: { equals: username, mode: "insensitive" } }] },
    });
    if (existing) {
      return NextResponse.json({ error: "Email or username already in use" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        username,
        email: email.toLowerCase().trim(),
        passwordHash,
        settings: { create: {} },
      },
      select: { id: true, email: true, username: true, name: true },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}