import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { sha256Hex } from "@/lib/security/tokens";
import {
  deleteStorageObjects,
  headStorageObject,
  isR2Configured,
  readObjectHeadBytes,
} from "@/lib/storage/r2";
import {
  transferCompleteSchema,
  verifyMagicBytes,
} from "@/lib/validation/files";

export async function POST(request: Request) {
  if (!isR2Configured()) {
    return NextResponse.json({ error: "Storage not configured." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = transferCompleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid share token." }, { status: 400 });
  }

  const tokenHash = sha256Hex(parsed.data.shareToken);
  const shareLink = await prisma.shareLink.findUnique({
    where: { tokenHash },
    include: { files: true },
  });

  if (!shareLink || shareLink.isRevoked || shareLink.expiresAt.getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "Upload session not found or expired." },
      { status: 404 },
    );
  }

  const invalidKeys: string[] = [];
  const validIds: string[] = [];

  for (const file of shareLink.files) {
    const head = await headStorageObject(file.storageKey);
    if (!head.exists || head.contentLength <= 0) {
      return NextResponse.json(
        { error: `File "${file.safeOriginalName}" has not finished uploading.` },
        { status: 400 },
      );
    }

    const sampleBytes = await readObjectHeadBytes(file.storageKey, 64);
    const sigValid = verifyMagicBytes(file.extension, sampleBytes);
    if (!sigValid) {
      invalidKeys.push(file.storageKey);
    } else {
      validIds.push(file.id);
    }
  }

  if (invalidKeys.length > 0) {
    // Delete rejected files immediately from R2 and revoke the share link
    await deleteStorageObjects(shareLink.files.map((f) => f.storageKey));
    await prisma.fileUpload.updateMany({
      where: { shareLinkId: shareLink.id },
      data: { status: "DELETED", deletedAt: new Date() },
    });
    await prisma.shareLink.update({
      where: { id: shareLink.id },
      data: { isRevoked: true },
    });

    return NextResponse.json(
      {
        error:
          "Upload rejected: file content signature did not match its extension or contained unsafe executable/HTML data.",
      },
      { status: 400 },
    );
  }

  await prisma.fileUpload.updateMany({
    where: { id: { in: validIds } },
    data: { status: "READY" },
  });

  const baseUrl =
    process.env.APP_URL?.replace(/\/$/, "") || new URL(request.url).origin;
  const shareUrl = `${baseUrl}/s/${parsed.data.shareToken}`;
  const qrDataUrl = await QRCode.toDataURL(shareUrl, {
    width: 280,
    margin: 2,
    color: { dark: "#0f2744", light: "#ffffff" },
  });

  return NextResponse.json({
    ok: true,
    shareUrl,
    qrDataUrl,
    expiresAt: shareLink.expiresAt.toISOString(),
    fileCount: validIds.length,
    passwordProtected: Boolean(shareLink.passwordHash),
    maxDownloads: shareLink.maxDownloads,
    oneTime: shareLink.oneTime,
  });
}
