import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { sha256Hex } from "@/lib/security/tokens";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  if (!token || token.length < 20) {
    return NextResponse.json({ error: "Invalid link." }, { status: 404 });
  }

  const tokenHash = sha256Hex(token);
  const shareLink = await prisma.shareLink.findUnique({
    where: { tokenHash },
    include: {
      files: {
        where: { status: "READY", deletedAt: null },
        select: {
          id: true,
          safeOriginalName: true,
          mimeType: true,
          extension: true,
          sizeBytes: true,
        },
      },
    },
  });

  if (!shareLink || shareLink.isRevoked) {
    return NextResponse.json(
      { error: "This share link is no longer available." },
      { status: 404 },
    );
  }

  if (shareLink.expiresAt.getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "This share link has expired." },
      { status: 410 },
    );
  }

  if (
    shareLink.maxDownloads !== null &&
    shareLink.downloadCount >= shareLink.maxDownloads
  ) {
    return NextResponse.json(
      { error: "This link has reached its maximum download limit." },
      { status: 410 },
    );
  }

  if (shareLink.files.length === 0) {
    return NextResponse.json(
      { error: "No downloadable files remain on this link." },
      { status: 404 },
    );
  }

  const remainingDownloads =
    shareLink.maxDownloads !== null
      ? Math.max(0, shareLink.maxDownloads - shareLink.downloadCount)
      : null;

  // Never expose file names until password is verified
  if (shareLink.passwordHash) {
    return NextResponse.json({
      requiresPassword: true,
      expiresAt: shareLink.expiresAt.toISOString(),
      fileCount: shareLink.files.length,
      remainingDownloads,
      oneTime: shareLink.oneTime,
      files: [],
    });
  }

  return NextResponse.json({
    requiresPassword: false,
    expiresAt: shareLink.expiresAt.toISOString(),
    fileCount: shareLink.files.length,
    remainingDownloads,
    oneTime: shareLink.oneTime,
    files: shareLink.files.map((f) => ({
      id: f.id,
      name: f.safeOriginalName,
      mimeType: f.mimeType,
      extension: f.extension,
      sizeBytes: f.sizeBytes.toString(),
    })),
  });
}
