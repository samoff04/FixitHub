import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const PEOPLE = [
  { username: "aarav", name: "Aarav Mehta", roles: ["frontend"], goals: ["hackathon", "startup"], availability: ["weekends"], skills: ["React", "Next.js", "TypeScript"], bio: "Frontend dev who loves fast UIs." },
  { username: "diya", name: "Diya Nair", roles: ["backend"], goals: ["hackathon"], availability: ["weekends", "weekday-eve"], skills: ["Node.js", "PostgreSQL", "Docker"], bio: "APIs, databases and calm deploys." },
  { username: "kabir", name: "Kabir Singh", roles: ["ml", "data"], goals: ["hackathon", "research"], availability: ["full-time"], skills: ["Python", "PyTorch", "Data Analysis"], bio: "Training small models that actually ship." },
  { username: "meera", name: "Meera Iyer", roles: ["designer"], goals: ["hackathon", "portfolio"], availability: ["weekends"], skills: ["Figma", "UI/UX"], bio: "Product designer, prototype-first." },
  { username: "rohan", name: "Rohan Das", roles: ["mobile"], goals: ["hackathon", "startup"], availability: ["flexible"], skills: ["Flutter", "Swift"], bio: "Mobile apps, offline-first." },
  { username: "sana", name: "Sana Khan", roles: ["pm", "frontend"], goals: ["hackathon", "startup"], availability: ["weekday-eve"], skills: ["Product Management", "React"], bio: "Keeps teams shipping." },
  { username: "vikram", name: "Vikram Rao", roles: ["devops", "backend"], goals: ["open-source", "hackathon"], availability: ["weekends"], skills: ["AWS", "Docker", "GraphQL"], bio: "Infra nerd." },
];

async function main() {
  const demoPassword = process.env.SEED_DEMO_PASSWORD;
  const domain = process.env.SEED_DEMO_EMAIL_DOMAIN?.trim().toLowerCase();
  if (!demoPassword || demoPassword.length < 8 || !domain) {
    throw new Error("Set SEED_DEMO_PASSWORD (8+ chars) and SEED_DEMO_EMAIL_DOMAIN before running the demo seed.");
  }
  const passwordHash = await bcrypt.hash(demoPassword, 10);
  const users: Record<string, string> = {};

  for (const p of PEOPLE) {
    const user = await prisma.user.upsert({
      where: { email: `${p.username}@${domain}` },
      update: {},
      create: {
        email: `${p.username}@${domain}`,
        username: p.username,
        name: p.name,
        passwordHash,
        bio: p.bio,
        college: "Demo Institute of Technology",
        gradYear: 2027,
        roles: p.roles,
        goals: p.goals,
        availability: p.availability,
        settings: { create: {} },
      },
    });
    users[p.username] = user.id;
    for (const name of p.skills) {
      const skill = await prisma.skill.upsert({ where: { name }, update: {}, create: { name } });
      await prisma.userSkill.upsert({
        where: { userId_skillId: { userId: user.id, skillId: skill.id } },
        update: {},
        create: { userId: user.id, skillId: skill.id, level: "advanced" },
      });
    }
  }

  const organizerId = users.sana;

  const start = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  const end = new Date(start.getTime() + 48 * 3600 * 1000);
  let event = await prisma.event.findFirst({ where: { title: "Campus Build Weekend" } });
  if (!event) {
    event = await prisma.event.create({
      data: {
        title: "Campus Build Weekend",
        description: "48 hours to build something people use. Open theme, teams of up to 4.",
        type: "Hackathon",
        organizerId,
        startDate: start,
        endDate: end,
        isOnline: false,
        location: "Main auditorium",
        maxTeamSize: 4,
        tags: ["web", "ai", "mobile"],
      },
    });
  }

  // Team "Lumen" has a frontend + backend and is hunting for design + ML.
  const existing = await prisma.team.findFirst({ where: { eventId: event.id, name: "Lumen" } });
  if (!existing) {
    const team = await prisma.team.create({
      data: {
        name: "Lumen",
        description: "An AI study planner that adapts to your exam calendar.",
        leaderId: users.aarav,
        eventId: event.id,
        maxMembers: 4,
        lookingForRoles: ["designer", "ml"],
        lookingForSkills: ["Figma", "Python"],
        members: { create: [{ userId: users.aarav, role: "LEADER" }, { userId: users.diya, role: "MEMBER" }] },
      },
    });
    await prisma.conversation.create({
      data: { isGroup: true, teamId: team.id, participants: { create: [{ userId: users.aarav }, { userId: users.diya }] } },
    });
  }

  // Everyone registers; leaders/members are not "looking".
  const onTeam = new Set([users.aarav, users.diya]);
  for (const id of Object.values(users)) {
    await prisma.eventParticipant.upsert({
      where: { eventId_userId: { eventId: event.id, userId: id } },
      update: {},
      create: {
        eventId: event.id,
        userId: id,
        lookingForTeam: !onTeam.has(id),
        note: id === users.kabir ? "Want to build something with on-device ML." : null,
      },
    });
  }

  console.log(`Demo seeded. Log in as aarav@${domain} (team leader) or meera@${domain} (designer) with the password you set.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });