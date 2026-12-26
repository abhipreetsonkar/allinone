import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { safeEqualStrings, sha256Hex } from "@/lib/security/tokens";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const token =
    request.headers.get("x-job-token") ||
    new URL(request.url).searchParams.get("token") ||
    "";

  if (!token || token.length < 20) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const job = await prisma.conversionJob.findUnique({
    where: { id },
    include: {
      results: {
        where: { deletedAt: null },
        select: { id: true, safeDownloadName: true, mimeType: true, sizeBytes: true },
      },
    },
  });

  if (!job || !safeEqualStrings(job.accessTokenHash, sha256Hex(token))) {
    return NextResponse.json({ error: "Job not found." }, { status: 404 });
  }

  return NextResponse.json({
    id: job.id,
    status: job.status,
    errorMessage: job.errorMessage,
    results: job.results.map((r) => ({
      ...r,
      sizeBytes: r.sizeBytes.toString(),
    })),
  });
}
