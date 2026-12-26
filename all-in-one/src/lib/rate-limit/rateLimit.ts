import Redis from "ioredis";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

const MAX_MEMORY_ENTRIES = 5000;
const memoryBuckets = new Map<string, { count: number; resetAtMs: number }>();

const globalForRedis = globalThis as unknown as {
  aioRedis?: Redis;
  aioRedisFailed?: boolean;
};

function getRedisClient(): Redis | null {
  const url = process.env.REDIS_URL;
  if (!url || globalForRedis.aioRedisFailed) return null;

  if (!globalForRedis.aioRedis) {
    const client = new Redis(url, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
      connectTimeout: 1500,
    });
    client.on("error", () => {
      // Fall back quietly during local dev when Redis container isn't running
      globalForRedis.aioRedisFailed = process.env.NODE_ENV !== "production";
    });
    globalForRedis.aioRedis = client;
  }

  return globalForRedis.aioRedis;
}

function checkMemoryRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): RateLimitResult {
  const now = Date.now();
  if (memoryBuckets.size > MAX_MEMORY_ENTRIES) {
    for (const [k, v] of memoryBuckets) {
      if (v.resetAtMs <= now) memoryBuckets.delete(k);
    }
  }

  const existing = memoryBuckets.get(key);
  if (!existing || existing.resetAtMs <= now) {
    const resetAtMs = now + windowSeconds * 1000;
    memoryBuckets.set(key, { count: 1, resetAtMs });
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAtMs };
  }

  existing.count += 1;
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetAtMs: existing.resetAtMs,
  };
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const redis = getRedisClient();
  if (!redis) {
    return checkMemoryRateLimit(key, limit, windowSeconds);
  }

  try {
    if (redis.status === "wait") {
      await redis.connect();
    }
    const fullKey = `aio:rl:${key}`;
    const current = await redis.incr(fullKey);
    if (current === 1) {
      await redis.expire(fullKey, windowSeconds);
    }
    const ttl = await redis.ttl(fullKey);
    const resetAtMs = Date.now() + Math.max(1, ttl) * 1000;
    return {
      allowed: current <= limit,
      remaining: Math.max(0, limit - current),
      resetAtMs,
    };
  } catch {
    return checkMemoryRateLimit(key, limit, windowSeconds);
  }
}

export async function clearRateLimit(key: string): Promise<void> {
  memoryBuckets.delete(key);
  const redis = getRedisClient();
  if (!redis) return;
  try {
    if (redis.status === "ready") {
      await redis.del(`aio:rl:${key}`);
    }
  } catch {
    // ignore cleanup failures
  }
}
