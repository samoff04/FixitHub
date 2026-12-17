import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, requireUser } from "@/lib/api-helpers";
import { computeChemistry, findMeetingWindows } from "@/lib/chemistry";

export const dynamic = "force-dynamic";

/** Team chemistry and shared free time. Only members can read it; raw timezones are never returned. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await requireUser();
  if (me instanceof NextResponse) return me;

  const members = await prisma.teamMember.findMany({
    where: { teamId: params.id },
    select: {
      userId: true,
      user: {
        select: {
          roles: true,
          goals: true,
          availability: true,
          timezone: true,
          skills: { select: { skill: { select: { name: true } } } },
          settings: { select: { showAvailability: true } },
        },
      },
    },
  });
  if (!members.some((m) => m.userId === me)) return fail("Only team members can see this", 403);

  const schedule = members.map((m) => {
    const hidden = m.userId !== me && m.user.settings?.showAvailability === false;
    return { timezone: hidden ? null : m.user.timezone, availability: hidden ? [] : m.user.availability };
  });
  const meeting = findMeetingWindows(schedule);

  const chemistry = computeChemistry(
    members.map((m) => ({ roles: m.user.roles, goals: m.user.goals, skillNames: m.user.skills.map((s) => s.skill.name) })),
    meeting.considered >= 2 ? meeting.sharedSlots : null
  );

  return NextResponse.json({
    chemistry,
    windows: meeting.windows,
    considered: meeting.considered,
    skipped: meeting.skipped,
    members: members.length,
  });
}
