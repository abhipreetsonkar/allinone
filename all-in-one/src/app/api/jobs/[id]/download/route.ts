import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { safeEqualStrings, sha256Hex } from "@/lib/security/tokens";
import { createPresignedDownloadUrl, isR2Configured } from "@/lib/storage/r2";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isR2Configured()) {
    return NextResponse.json({ error: "Storage not configured." }, { status: 503 });
  }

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
        take: 1,
      },
    },
  });

  if (!job || !safeEqualStrings(job.accessTokenHash, sha256Hex(token))) {
    return NextResponse.json({ error: "Job not found." }, { status: 404 });
  }

  if (job.status !== "COMPLETED" || job.results.length === 0) {
    return NextResponse.json({ error: "Result is not ready yet." }, { status: 409 });
  }

  const result = job.results[0];
  if (result.expiresAt.getTime() <= Date.now()) {
    return NextResponse.json({ error: "Result has expired." }, { status: 410 });
  }

  const downloadUrl = await createPresignedDownloadUrl({
    key: result.storageKey,
    downloadFilename: result.safeDownloadName,
    expiresInSeconds: 300,
  });

  return NextResponse.json({
    ok: true,
    downloadUrl,
    filename: result.safeDownloadName,
  });
}
