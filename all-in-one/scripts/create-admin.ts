import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/security/password";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error("ERROR: Set a valid ADMIN_EMAIL environment variable.");
    process.exit(1);
  }

  if (password.length < 12) {
    console.error(
      "ERROR: ADMIN_PASSWORD must be at least 12 characters long. Refusing to create weak admin.",
    );
    process.exit(1);
  }

  const existingCount = await prisma.admin.count();
  const existing = await prisma.admin.findUnique({ where: { email } });

  if (existingCount > 0 && !existing) {
    console.error(
      "ERROR: An administrator account already exists. Single-admin mode refuses creating additional admins.",
    );
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);

  if (existing) {
    await prisma.admin.update({
      where: { id: existing.id },
      data: { passwordHash },
    });
    await prisma.adminSession.deleteMany({ where: { adminId: existing.id } });
    await prisma.auditLog.create({
      data: {
        adminId: existing.id,
        action: "ADMIN_PASSWORD_RESET_CLI",
        target: email,
      },
    });
    console.log(`Updated password for existing single admin (${email}) and revoked active sessions.`);
  } else {
    const admin = await prisma.admin.create({
      data: {
        email,
        passwordHash,
      },
    });
    await prisma.auditLog.create({
      data: {
        adminId: admin.id,
        action: "ADMIN_CREATED_CLI",
        target: email,
      },
    });
    console.log(`Created single administrator account (${email}).`);
    console.log("TIP: Remove ADMIN_PASSWORD from your .env file now.");
  }
}

main()
  .catch((err) => {
    console.error("Failed to create admin:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
