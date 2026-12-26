import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { prisma } from "../src/lib/database/prisma";
import {
  downloadObjectBuffer,
  uploadBufferToR2,
} from "../src/lib/storage/r2";
import { generateStorageKey } from "../src/lib/validation/files";
import { runExpiredCleanup } from "./cleanup/cleanupExpired";
import { processImageTool } from "./processors/imageProcessor";
import { processPdfTool } from "./processors/pdfProcessor";

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";
const CONCURRENCY = Math.min(Math.max(Number(process.env.WORKER_CONCURRENCY || "2"), 1), 8);

const connection = new IORedis(REDIS_URL, { maxRetriesPerRequest: null });

export const CONVERSION_QUEUE_NAME = "aio-conversions";
export const CLEANUP_QUEUE_NAME = "aio-cleanup";

async function getRetentionHours(): Promise<number> {
  try {
    const setting = await prisma.siteSetting.findUnique({
      where: { key: "default_result_retention_hours" },
    });
    const hours = (setting?.value as { value?: number } | null)?.value;
    return typeof hours === "number" && hours >= 1 ? hours : 2;
  } catch {
    return 2;
  }
}

const conversionWorker = new Worker<{ jobId: string }>(
  CONVERSION_QUEUE_NAME,
  async (bullJob) => {
    const { jobId } = bullJob.data;
    const job = await prisma.conversionJob.findUnique({
      where: { id: jobId },
      include: { tool: true },
    });
    if (!job) return;

    const workDir = path.join(os.tmpdir(), "aio-jobs", randomUUID());
    await fs.mkdir(workDir, { recursive: true });

    try {
      await prisma.conversionJob.update({
        where: { id: job.id },
        data: {
          status: "PROCESSING",
          startedAt: new Date(),
          attempts: { increment: 1 },
        },
      });

      const inputEntries = job.inputKeys as { key: string; name: string }[];
      const inputs = await Promise.all(
        inputEntries.map(async (entry) => ({
          name: entry.name,
          buffer: await downloadObjectBuffer(entry.key),
        })),
      );

      const options = (job.options as Record<string, unknown> | null) ?? {};
      const result =
        job.tool.engineType === "image"
          ? await processImageTool(job.tool.slug, inputs, options)
          : await processPdfTool(job.tool.slug, inputs, options, workDir);

      const ext = result.filename.split(".").pop()?.toLowerCase() || "bin";
      const storageKey = generateStorageKey("results", ext);
      await uploadBufferToR2({
        key: storageKey,
        body: result.buffer,
        contentType: result.mimeType,
      });

      const retentionHours = await getRetentionHours();
      const expiresAt = new Date(Date.now() + retentionHours * 3600 * 1000);

      await prisma.jobResult.create({
        data: {
          jobId: job.id,
          storageKey,
          safeDownloadName: result.filename,
          mimeType: result.mimeType,
          sizeBytes: BigInt(result.buffer.length),
          expiresAt,
        },
      });

      await prisma.conversionJob.update({
        where: { id: job.id },
        data: { status: "COMPLETED", completedAt: new Date(), errorMessage: null },
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message.slice(0, 300)
          : "Processing failed unexpectedly.";
      await prisma.conversionJob.update({
        where: { id: job.id },
        data: {
          status: "FAILED",
          errorMessage: msg,
          completedAt: new Date(),
        },
      });
      throw err;
    } finally {
      await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  },
  {
    connection,
    concurrency: CONCURRENCY,
  },
);

const cleanupQueue = new Queue(CLEANUP_QUEUE_NAME, { connection });
const cleanupWorker = new Worker(
  CLEANUP_QUEUE_NAME,
  async () => {
    const summary = await runExpiredCleanup();
    console.log("[cleanup]", summary);
  },
  { connection, concurrency: 1 },
);

async function start() {
  await cleanupQueue.upsertJobScheduler(
    "scheduled-expired-cleanup",
    { every: 10 * 60 * 1000 },
    {
      name: "scheduled-expired-cleanup",
      data: {},
      opts: {
        removeOnComplete: 5,
        removeOnFail: 10,
      },
    },
  );
  console.log(`ALL IN ONE worker started (concurrency=${CONCURRENCY}).`);
}

conversionWorker.on("failed", (job, err) => {
  console.error(`[conversion-failed] job=${job?.id}`, err.message);
});

cleanupWorker.on("failed", (job, err) => {
  console.error(`[cleanup-failed] job=${job?.id}`, err.message);
});

void start();
