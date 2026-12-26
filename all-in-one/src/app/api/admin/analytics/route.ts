import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireAdminApi } from "@/modules/auth/session";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 30);

  const [topTools, recentEvents] = await Promise.all([
    prisma.usageEvent.groupBy({
      by: ["toolSlug"],
      where: { dayBucket: { gte: since } },
      _sum: { count: true },
      orderBy: { _sum: { count: "desc" } },
      take: 15,
    }),
    prisma.usageEvent.findMany({
      where: { dayBucket: { gte: since } },
      orderBy: { dayBucket: "desc" },
      take: 100,
    }),
  ]);

  return NextResponse.json({
    topTools: topTools.map((row) => ({
      toolSlug: row.toolSlug,
      total: row._sum.count ?? 0,
    })),
    recentEvents,
  });
}
