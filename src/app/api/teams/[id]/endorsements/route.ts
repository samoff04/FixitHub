import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { endorsementSchema } from "@/lib/validations";
import { fail, limited, readJson, requireUser } from "@/lib/api-helpers";
import { ENDORSEMENT_VALUES } from "@/lib/chemistry";

async function isMember(teamId: string, userId: string) {
  return !!(await prisma.teamMember.findUnique({ where: { teamId_userId: { teamId, userId } }, select: { id: true } }));
}

/** The endorsements I've given to teammates on this team, keyed by teammate. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  if (!(await isMember(params.id, me))) return fail("Only team members can see this", 403);

  const rows = await prisma.endorsement.findMany({ where: { teamId: params.id, fromId: me }, select: { toId: true, trait: true } });
  const given: Record<string, string[]> = {};
  for (const r of rows) (given[r.toId] ??= []).push(r.trait);
  return NextResponse.json({ given });
}

/** Replace the set of traits I endorse a teammate for. An empty list withdraws my endorsement. */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;
  const rl = limited(`endorse:${me}`, 40, 60 * 60 * 1000);
  if (rl) return rl;

  const parsed = endorsementSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Choose up to three traits.");
  const { toId } = parsed.data;
  const traits = [...new Set(parsed.data.traits)];

  if (toId === me) return fail("You can't endorse yourself.", 400);
  if (traits.some((t) => !ENDORSEMENT_VALUES.includes(t))) return fail("Unknown trait.");
  if (!(await isMember(params.id, me)) || !(await isMember(params.id, toId))) {
    return fail("You can only endorse people you have been on a team with.", 403);
  }

  await prisma.$transaction([
    prisma.endorsement.deleteMany({ where: { teamId: params.id, fromId: me, toId } }),
    ...(traits.length ? [prisma.endorsement.createMany({ data: traits.map((trait) => ({ teamId: params.id, fromId: me, toId, trait })) })] : []),
  ]);
  return NextResponse.json({ success: true });
}
