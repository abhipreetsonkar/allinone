import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { checkRateLimit } from "@/lib/rate-limit/rateLimit";
import { hashPassword } from "@/lib/security/password";
import {
  generateOpaqueToken,
  getClientIp,
  hashIp,
  sha256Hex,
} from "@/lib/security/tokens";
import {
  createPresignedUploadUrl,
  isR2Configured,
} from "@/lib/storage/r2";
import {
  ALLOWED_EXTENSIONS,
  extractSafeExtension,
  generateStorageKey,
  isAllowedExtension,
  sanitizeFilename,
  transferInitSchema,
} from "@/lib/validation/files";
import { getTransferLimits } from "@/modules/files/settings";

export async function POST(request: Request) {
  const ipHash = hashIp(getClientIp(request.headers)) || "unknown";
  const rate = await checkRateLimit(`transfer-init:${ipHash}`, 20, 600);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many upload requests. Please wait a few minutes and try again." },
      { status: 429 },
    );
  }

  if (!isR2Configured()) {
    return NextResponse.json(
      {
        error:
          "Private file storage (Cloudflare R2) is not configured yet. Add R2_* keys in your .env file to enable live transfers.",
      },
      { status: 503 },
    );
  }

  const limits = await getTransferLimits();
  if (limits.maintenanceMode) {
    return NextResponse.json(
      { error: "File transfer is temporarily paused for maintenance." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = transferInitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid upload options or file list." },
      { status: 400 },
    );
  }

  const maxBytes = limits.maxUploadMb * 1024 * 1024;
  const requestedExpiry = limits.allowedExpirationsHours.includes(parsed.data.expiresInHours)
    ? parsed.data.expiresInHours
    : limits.allowedExpirationsHours[0] ?? 24;

  const validatedFiles: {
    safeName: string;
    ext: string;
    contentType: string;
    sizeBytes: number;
    storageKey: string;
  }[] = [];

  let totalBytes = 0;
  for (const file of parsed.data.files) {
    const safeName = sanitizeFilename(file.name);
    const ext = extractSafeExtension(safeName);
    if (!isAllowedExtension(ext)) {
      return NextResponse.json(
        {
          error: `File type ".${ext || "unknown"}" is not allowed for security reasons.`,
        },
        { status: 400 },
      );
    }
    if (file.sizeBytes <= 0 || file.sizeBytes > maxBytes) {
      return NextResponse.json(
        {
          error: `"${safeName}" exceeds the maximum allowed size of ${limits.maxUploadMb} MB.`,
        },
        { status: 400 },
      );
    }
    totalBytes += file.sizeBytes;
    if (totalBytes > maxBytes * 2) {
      return NextResponse.json(
        { error: "Total bundle size exceeds the allowed limit." },
        { status: 400 },
      );
    }

    validatedFiles.push({
      safeName,
      ext,
      contentType: ALLOWED_EXTENSIONS[ext],
      sizeBytes: file.sizeBytes,
      storageKey: generateStorageKey("uploads", ext),
    });
  }

  const rawShareToken = generateOpaqueToken(32);
  const tokenHash = sha256Hex(rawShareToken);
  const expiresAt = new Date(Date.now() + requestedExpiry * 3600 * 1000);
  const passwordHash = parsed.data.password
    ? await hashPassword(parsed.data.password)
    : null;
  const maxDownloads = parsed.data.oneTime
    ? 1
    : parsed.data.maxDownloads ?? null;

  try {
    const shareLink = await prisma.shareLink.create({
      data: {
        tokenHash,
        passwordHash,
        maxDownloads,
        oneTime: parsed.data.oneTime,
        expiresAt,
      },
    });

    const uploadPlans = await Promise.all(
      validatedFiles.map(async (f) => {
        const record = await prisma.fileUpload.create({
          data: {
            storageKey: f.storageKey,
            safeOriginalName: f.safeName,
            mimeType: f.contentType,
            extension: f.ext,
            sizeBytes: BigInt(f.sizeBytes),
            status: "PENDING",
            expiresAt,
            shareLinkId: shareLink.id,
          },
        });

        const uploadUrl = await createPresignedUploadUrl({
          key: f.storageKey,
          contentType: f.contentType,
          expiresInSeconds: 600,
        });

        return {
          fileId: record.id,
          name: f.safeName,
          contentType: f.contentType,
          sizeBytes: f.sizeBytes,
          uploadUrl,
        };
      }),
    );

    return NextResponse.json({
      shareToken: rawShareToken,
      expiresAt: expiresAt.toISOString(),
      uploads: uploadPlans,
    });
  } catch (err) {
    console.error("transfer/init error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Could not initialize upload session. Check database and storage config." },
      { status: 500 },
    );
  }
}
