import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

async function main() {
  const { PrismaClient } = await import("../src/generated/prisma/client.js");

  const adapter = new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL!,
  });
  const prisma = new PrismaClient({ adapter });

  console.log("Seeding database...");

  const hashedPassword = await bcrypt.hash("admin123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@lab.local" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@lab.local",
      password: hashedPassword,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  await prisma.rotationOrder.upsert({
    where: { userId: admin.id },
    update: {},
    create: {
      userId: admin.id,
      order: 1,
      isActive: true,
    },
  });

  console.log("Seed complete. Admin user created:", admin.email);
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  process.exit(1);
});
