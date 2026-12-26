import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireAdminApi } from "@/modules/auth/session";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const [
    totalTools,
    enabledTools,
    uploadsToday,
    activeStorage,
    shareDownloads,
    activeJobs,
    failedJobs,
    maintenanceSetting,
    adSetting,
    recentLogs,
  ] = await Promise.all([
    prisma.tool.count(),
    prisma.tool.count({ where: { isEnabled: true } }),
    prisma.fileUpload.count({ where: { createdAt: { gte: startOfDay } } }),
    prisma.fileUpload.aggregate({
      where: { status: "READY", deletedAt: null },
      _sum: { sizeBytes: true },
    }),
    prisma.shareLink.aggregate({ _sum: { downloadCount: true } }),
    prisma.conversionJob.count({
      where: { status: { in: ["QUEUED", "PROCESSING"] } },
    }),
    prisma.conversionJob.count({ where: { status: "FAILED" } }),
    prisma.siteSetting.findUnique({ where: { key: "maintenance_mode" } }),
    prisma.adSetting.findUnique({ where: { id: "default" } }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { admin: { select: { email: true } } },
    }),
  ]);

  return NextResponse.json({
    metrics: {
      totalTools,
      enabledTools,
      uploadsToday,
      totalDownloads: shareDownloads._sum.downloadCount ?? 0,
      storageBytes: (activeStorage._sum.sizeBytes ?? BigInt(0)).toString(),
      activeJobs,
      failedJobs,
      maintenanceMode: Boolean(
        (maintenanceSetting?.value as { enabled?: boolean } | null)?.enabled,
      ),
      adsEnabled: Boolean(adSetting?.adsEnabled),
    },
    recentLogs,
  });
}
