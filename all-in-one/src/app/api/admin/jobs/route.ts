import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireAdminApi } from "@/modules/auth/session";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const jobs = await prisma.conversionJob.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      status: true,
      attempts: true,
      errorMessage: true,
      startedAt: true,
      completedAt: true,
      expiresAt: true,
      createdAt: true,
      tool: { select: { slug: true, titleEn: true } },
    },
  });

  return NextResponse.json({ jobs });
}
