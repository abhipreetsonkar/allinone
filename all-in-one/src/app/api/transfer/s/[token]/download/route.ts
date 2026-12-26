import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { checkRateLimit } from "@/lib/rate-limit/rateLimit";
import { verifyPassword } from "@/lib/security/password";
import { getClientIp, hashIp, sha256Hex } from "@/lib/security/tokens";
import { createPresignedDownloadUrl, isR2Configured } from "@/lib/storage/r2";
import { shareDownloadSchema } from "@/lib/validation/files";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  if (!isR2Configured()) {
    return NextResponse.json({ error: "Storage not configured." }, { status: 503 });
  }

  const { token } = await context.params;
  if (!token || token.length < 20) {
    return NextResponse.json({ error: "Invalid link." }, { status: 404 });
  }

  const ipHash = hashIp(getClientIp(request.headers)) || "unknown";
  const rate = await checkRateLimit(`share-dl:${ipHash}:${sha256Hex(token).slice(0, 12)}`, 15, 600);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes and try again." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = shareDownloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid download request." }, { status: 400 });
  }

  const tokenHash = sha256Hex(token);
  const shareLink = await prisma.shareLink.findUnique({
    where: { tokenHash },
    include: {
      files: {
        where: { status: "READY", deletedAt: null },
      },
    },
  });

  if (!shareLink || shareLink.isRevoked) {
    return NextResponse.json({ error: "Share link unavailable." }, { status: 404 });
  }

  if (shareLink.expiresAt.getTime() <= Date.now()) {
    return NextResponse.json({ error: "Share link has expired." }, { status: 410 });
  }

  if (shareLink.passwordHash) {
    if (!parsed.data.password) {
      return NextResponse.json(
        { error: "Password required to unlock this file.", requiresPassword: true },
        { status: 401 },
      );
    }
    const ok = await verifyPassword(shareLink.passwordHash, parsed.data.password);
    if (!ok) {
      return NextResponse.json(
        { error: "Incorrect password.", requiresPassword: true },
        { status: 401 },
      );
    }
  }

  // Unlock mode: if caller passes fileId === "__unlock__", return file list without consuming a download
  if (parsed.data.fileId === "__unlock__") {
    return NextResponse.json({
      unlocked: true,
      files: shareLink.files.map((f) => ({
        id: f.id,
        name: f.safeOriginalName,
        mimeType: f.mimeType,
        extension: f.extension,
        sizeBytes: f.sizeBytes.toString(),
      })),
    });
  }

  const targetFile = shareLink.files.find((f) => f.id === parsed.data.fileId);
  if (!targetFile) {
    return NextResponse.json({ error: "File not found in this share." }, { status: 404 });
  }

  // Atomically increment downloadCount only while still below maxDownloads
  const incremented = await prisma.shareLink.updateMany({
    where: {
      id: shareLink.id,
      isRevoked: false,
      expiresAt: { gt: new Date() },
      ...(shareLink.maxDownloads !== null
        ? { downloadCount: { lt: shareLink.maxDownloads } }
        : {}),
    },
    data: {
      downloadCount: { increment: 1 },
    },
  });

  if (incremented.count === 0) {
    return NextResponse.json(
      { error: "Download limit reached or link expired." },
      { status: 410 },
    );
  }

  // If one-time link, revoke immediately so future opens show expired (cleanup worker purges R2 object)
  if (shareLink.oneTime && shareLink.files.length === 1) {
    await prisma.shareLink.update({
      where: { id: shareLink.id },
      data: { isRevoked: true },
    });
  }

  const downloadUrl = await createPresignedDownloadUrl({
    key: targetFile.storageKey,
    downloadFilename: targetFile.safeOriginalName,
    expiresInSeconds: 300,
  });

  return NextResponse.json({
    ok: true,
    downloadUrl,
    filename: targetFile.safeOriginalName,
  });
}
