import { Queue } from "bullmq";
import IORedis from "ioredis";
import { z } from "zod";

export const createJobSchema = z.object({
  toolSlug: z.string().trim().min(2).max(80),
  files: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(260),
        sizeBytes: z.number().int().min(1),
      }),
    )
    .min(1)
    .max(20),
  options: z.record(z.string(), z.unknown()).optional(),
});

export const startJobSchema = z.object({
  token: z.string().trim().min(20).max(120),
});

const globalForQueue = globalThis as unknown as {
  aioConversionQueue?: Queue;
};

export function getConversionQueue(): Queue {
  if (!globalForQueue.aioConversionQueue) {
    const connection = new IORedis(
      process.env.REDIS_URL || "redis://localhost:6379",
      {
        maxRetriesPerRequest: 1,
        lazyConnect: true,
        connectTimeout: 2000,
      },
    );
    globalForQueue.aioConversionQueue = new Queue("aio-conversions", {
      connection,
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: 50,
        removeOnFail: 50,
      },
    });
  }
  return globalForQueue.aioConversionQueue;
}
