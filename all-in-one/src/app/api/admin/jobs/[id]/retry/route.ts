import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { logAudit, requireAdminApi } from "@/modules/auth/session";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const job = await prisma.conversionJob.findUnique({ where: { id } });
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  if (job.status !== "FAILED") {
    return NextResponse.json(
      { error: "Only failed jobs can be queued for retry" },
      { status: 400 },
    );
  }

  const updated = await prisma.conversionJob.update({
    where: { id },
    data: {
      status: "QUEUED",
      errorMessage: null,
      startedAt: null,
      completedAt: null,
    },
  });

  await logAudit({
    adminId: auth.admin.adminId,
    action: "JOB_RETRY_QUEUED",
    target: updated.id,
    headers: request.headers,
  });

  return NextResponse.json({ job: updated });
}
