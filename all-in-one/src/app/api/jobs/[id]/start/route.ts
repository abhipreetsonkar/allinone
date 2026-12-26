import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { safeEqualStrings, sha256Hex } from "@/lib/security/tokens";
import {
  deleteStorageObjects,
  headStorageObject,
  readObjectHeadBytes,
} from "@/lib/storage/r2";
import { verifyMagicBytes } from "@/lib/validation/files";
import { getConversionQueue, startJobSchema } from "@/lib/validation/jobs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = startJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid job token." }, { status: 400 });
  }

  const job = await prisma.conversionJob.findUnique({ where: { id } });
  if (!job || !safeEqualStrings(job.accessTokenHash, sha256Hex(parsed.data.token))) {
    return NextResponse.json({ error: "Job not found." }, { status: 404 });
  }

  const inputs = job.inputKeys as { key: string; name: string; extension: string }[];
  for (const input of inputs) {
    const head = await headStorageObject(input.key);
    if (!head.exists || head.contentLength <= 0) {
      return NextResponse.json(
        { error: `File "${input.name}" upload is incomplete.` },
        { status: 400 },
      );
    }
    const bytes = await readObjectHeadBytes(input.key, 64);
    if (!verifyMagicBytes(input.extension, bytes)) {
      await deleteStorageObjects(inputs.map((i) => i.key));
      await prisma.conversionJob.update({
        where: { id: job.id },
        data: {
          status: "FAILED",
          errorMessage: "File signature did not match extension.",
        },
      });
      return NextResponse.json(
        { error: "Rejected: file content signature is unsafe or mismatched." },
        { status: 400 },
      );
    }
  }

  try {
    await getConversionQueue().add("convert", { jobId: job.id });
  } catch {
    return NextResponse.json(
      { error: "Processing queue (Redis) is unavailable right now." },
      { status: 503 },
    );
  }

  return NextResponse.json({ ok: true, status: "QUEUED" });
}
