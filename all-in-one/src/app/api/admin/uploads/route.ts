import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireAdminApi } from "@/modules/auth/session";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const uploads = await prisma.fileUpload.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      safeOriginalName: true,
      mimeType: true,
      extension: true,
      sizeBytes: true,
      status: true,
      expiresAt: true,
      createdAt: true,
      shareLink: {
        select: {
          downloadCount: true,
          maxDownloads: true,
          oneTime: true,
          isRevoked: true,
        },
      },
    },
  });

  return NextResponse.json({
    uploads: uploads.map((u) => ({
      ...u,
      sizeBytes: u.sizeBytes.toString(),
    })),
  });
}
