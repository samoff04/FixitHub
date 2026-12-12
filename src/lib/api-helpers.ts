import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { rateLimit } from "./rate-limit";

export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Returns the signed-in user's id or null. */
export async function getMeId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return ((session?.user as any)?.id as string | undefined) ?? null;
}

/** Throws-free auth guard: `const me = await requireUser(); if (me instanceof NextResponse) return me;` */
export async function requireUser(): Promise<string | NextResponse> {
  const id = await getMeId();
  return id ?? fail("Please sign in to continue", 401);
}

export function limited(key: string, max: number, windowMs: number): NextResponse | null {
  const r = rateLimit(key, max, windowMs);
  if (r.ok) return null;
  return NextResponse.json(
    { error: `Too many requests. Try again in ${Math.ceil(r.retryAfterMs / 1000)}s.` },
    { status: 429, headers: { "Retry-After": String(Math.ceil(r.retryAfterMs / 1000)) } }
  );
}

export async function readJson(req: Request): Promise<any> {
  try {
    return await req.json();
  } catch {
    return {};
  }
}
