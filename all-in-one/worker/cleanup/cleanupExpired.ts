import { prisma } from "../../src/lib/database/prisma";
import {
  deleteStorageObjects,
  isR2Configured,
} from "../../src/lib/storage/r2";

export interface CleanupSummary {
  uploadsDeleted: number;
  resultsDeleted: number;
  shareLinksDeleted: number;
  jobsDeleted: number;
  storageObjectsDeleted: number;
  storageObjectsFailed: number;
}

/**
 * Deletes expired, revoked, or consumed files from Cloudflare R2 FIRST,
 * confirms deletion, and only then removes associated database records.
 */
export async function runExpiredCleanup(): Promise<CleanupSummary> {
  const now = new Date();
  const r2Ready = isR2Configured();

  const summary: CleanupSummary = {
    uploadsDeleted: 0,
    resultsDeleted: 0,
    shareLinksDeleted: 0,
    jobsDeleted: 0,
    storageObjectsDeleted: 0,
    storageObjectsFailed: 0,
  };

  // 1. Expired or marked-deleted FileUpload rows
  const expiredUploads = await prisma.fileUpload.findMany({
    where: {
      OR: [
        { expiresAt: { lte: now } },
        { status: "DELETED" },
        { shareLink: { isRevoked: true } },
      ],
    },
    take: 500,
    select: { id: true, storageKey: true },
  });

  if (expiredUploads.length > 0) {
    let deletableIds = expiredUploads.map((u) => u.id);

    if (r2Ready) {
      const { deleted, failed } = await deleteStorageObjects(
        expiredUploads.map((u) => u.storageKey),
      );
      summary.storageObjectsDeleted += deleted.length;
      summary.storageObjectsFailed += failed.length;
      const failedSet = new Set(failed);
      deletableIds = expiredUploads
        .filter((u) => !failedSet.has(u.storageKey))
        .map((u) => u.id);
    }

    if (deletableIds.length > 0) {
      const res = await prisma.fileUpload.deleteMany({
        where: { id: { in: deletableIds } },
      });
      summary.uploadsDeleted = res.count;
    }
  }

  // 2. Expired JobResult rows
  const expiredResults = await prisma.jobResult.findMany({
    where: {
      OR: [{ expiresAt: { lte: now } }, { deletedAt: { not: null } }],
    },
    take: 500,
    select: { id: true, storageKey: true },
  });

  if (expiredResults.length > 0) {
    let deletableIds = expiredResults.map((r) => r.id);

    if (r2Ready) {
      const { deleted, failed } = await deleteStorageObjects(
        expiredResults.map((r) => r.storageKey),
      );
      summary.storageObjectsDeleted += deleted.length;
      summary.storageObjectsFailed += failed.length;
      const failedSet = new Set(failed);
      deletableIds = expiredResults
        .filter((r) => !failedSet.has(r.storageKey))
        .map((r) => r.id);
    }

    if (deletableIds.length > 0) {
      const res = await prisma.jobResult.deleteMany({
        where: { id: { in: deletableIds } },
      });
      summary.resultsDeleted = res.count;
    }
  }

  // 3. Remove empty/expired/revoked ShareLinks
  const shareRes = await prisma.shareLink.deleteMany({
    where: {
      OR: [
        { expiresAt: { lte: now } },
        { isRevoked: true, files: { none: {} } },
      ],
      files: { none: {} },
    },
  });
  summary.shareLinksDeleted = shareRes.count;

  // 4. Remove expired ConversionJobs whose results are gone
  const jobRes = await prisma.conversionJob.deleteMany({
    where: {
      expiresAt: { lte: now },
      results: { none: {} },
    },
  });
  summary.jobsDeleted = jobRes.count;

  return summary;
}
