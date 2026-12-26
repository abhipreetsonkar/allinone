import { prisma } from "../src/lib/database/prisma";
import { runExpiredCleanup } from "../worker/cleanup/cleanupExpired";

async function main() {
  console.log("Running expired file & job cleanup...");
  const summary = await runExpiredCleanup();
  console.log("Cleanup summary:", summary);
  if (summary.storageObjectsFailed > 0) {
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error("Cleanup failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
