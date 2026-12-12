import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SKILLS = [
  ["React", "Frontend"], ["Next.js", "Frontend"], ["TypeScript", "Language"],
  ["Node.js", "Backend"], ["Python", "Language"], ["Django", "Backend"],
  ["PostgreSQL", "Database"], ["MongoDB", "Database"], ["TensorFlow", "ML"],
  ["PyTorch", "ML"], ["Figma", "Design"], ["UI/UX", "Design"],
  ["Solidity", "Blockchain"], ["Flutter", "Mobile"], ["Swift", "Mobile"],
  ["Docker", "DevOps"], ["AWS", "DevOps"], ["GraphQL", "Backend"],
  ["Product Management", "PM"], ["Data Analysis", "Data"],
];

async function main() {
  for (const [name, category] of SKILLS) {
    await prisma.skill.upsert({ where: { name }, update: {}, create: { name, category } });
  }

  // Optional admin: only created when you provide credentials via environment variables.
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("Seeded skills. Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to also create an admin user.");
    return;
  }
  if (password.length < 8) throw new Error("SEED_ADMIN_PASSWORD must be at least 8 characters");

  const admin = await prisma.user.upsert({
    where: { email },
    update: { role: "ADMIN" },
    create: {
      email,
      username: process.env.SEED_ADMIN_USERNAME?.trim() || "admin",
      name: "Admin",
      passwordHash: await bcrypt.hash(password, 10),
      role: "ADMIN",
      settings: { create: {} },
    },
  });
  console.log("Seeded skills and admin user:", admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });