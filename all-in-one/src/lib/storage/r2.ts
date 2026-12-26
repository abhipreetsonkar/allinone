import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const globalForS3 = globalThis as unknown as {
  aioR2Client?: S3Client;
};

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ENDPOINT &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME,
  );
}

export function getR2BucketName(): string {
  const bucket = process.env.R2_BUCKET_NAME;
  if (!bucket) {
    throw new Error("R2_BUCKET_NAME is not configured.");
  }
  return bucket;
}

export function getR2Client(): S3Client {
  if (!isR2Configured()) {
    throw new Error("Cloudflare R2 storage environment variables are missing.");
  }

  if (!globalForS3.aioR2Client) {
    globalForS3.aioR2Client = new S3Client({
      region: "auto",
      endpoint: process.env.R2_ENDPOINT,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY as string,
      },
      // Compatible with Cloudflare R2 and local MinIO
      forcePathStyle: Boolean(process.env.R2_FORCE_PATH_STYLE === "true"),
    });
  }

  return globalForS3.aioR2Client;
}

export async function createPresignedUploadUrl(params: {
  key: string;
  contentType: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const expiresIn = Math.min(Math.max(params.expiresInSeconds ?? 600, 60), 600);
  const command = new PutObjectCommand({
    Bucket: getR2BucketName(),
    Key: params.key,
    ContentType: params.contentType,
  });
  return getSignedUrl(getR2Client(), command, { expiresIn });
}

export async function createPresignedDownloadUrl(params: {
  key: string;
  downloadFilename: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const expiresIn = Math.min(Math.max(params.expiresInSeconds ?? 300, 60), 300);
  const safeName = params.downloadFilename.replace(/["\\\r\n]/g, "_");
  const command = new GetObjectCommand({
    Bucket: getR2BucketName(),
    Key: params.key,
    ResponseContentDisposition: `attachment; filename="${safeName}"`,
  });
  return getSignedUrl(getR2Client(), command, { expiresIn });
}

export async function headStorageObject(key: string): Promise<{
  exists: boolean;
  contentLength: number;
}> {
  try {
    const res = await getR2Client().send(
      new HeadObjectCommand({
        Bucket: getR2BucketName(),
        Key: key,
      }),
    );
    return {
      exists: true,
      contentLength: res.ContentLength ?? 0,
    };
  } catch {
    return { exists: false, contentLength: 0 };
  }
}

export async function readObjectHeadBytes(
  key: string,
  byteCount = 64,
): Promise<Buffer> {
  const res = await getR2Client().send(
    new GetObjectCommand({
      Bucket: getR2BucketName(),
      Key: key,
      Range: `bytes=0-${Math.max(15, byteCount - 1)}`,
    }),
  );

  if (!res.Body) return Buffer.alloc(0);
  const bytes = await res.Body.transformToByteArray();
  return Buffer.from(bytes);
}

export async function uploadBufferToR2(params: {
  key: string;
  body: Buffer;
  contentType: string;
}): Promise<void> {
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: getR2BucketName(),
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    }),
  );
}

export async function downloadObjectBuffer(key: string): Promise<Buffer> {
  const res = await getR2Client().send(
    new GetObjectCommand({
      Bucket: getR2BucketName(),
      Key: key,
    }),
  );
  if (!res.Body) throw new Error("Empty object body from storage");
  const bytes = await res.Body.transformToByteArray();
  return Buffer.from(bytes);
}

export async function deleteStorageObjects(keys: string[]): Promise<{
  deleted: string[];
  failed: string[];
}> {
  const uniqueKeys = Array.from(new Set(keys.filter(Boolean)));
  if (uniqueKeys.length === 0) return { deleted: [], failed: [] };

  const deleted: string[] = [];
  const failed: string[] = [];
  const client = getR2Client();
  const bucket = getR2BucketName();

  // S3 DeleteObjects accepts up to 1000 keys per request
  for (let i = 0; i < uniqueKeys.length; i += 500) {
    const chunk = uniqueKeys.slice(i, i + 500);
    try {
      const res = await client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: {
            Objects: chunk.map((Key) => ({ Key })),
            Quiet: false,
          },
        }),
      );
      const deletedSet = new Set(
        (res.Deleted ?? []).map((d) => d.Key).filter((k): k is string => Boolean(k)),
      );
      const errorSet = new Set(
        (res.Errors ?? []).map((e) => e.Key).filter((k): k is string => Boolean(k)),
      );
      for (const k of chunk) {
        if (errorSet.has(k)) {
          failed.push(k);
        } else if (deletedSet.has(k) || !errorSet.has(k)) {
          deleted.push(k);
        }
      }
    } catch {
      failed.push(...chunk);
    }
  }

  return { deleted, failed };
}
