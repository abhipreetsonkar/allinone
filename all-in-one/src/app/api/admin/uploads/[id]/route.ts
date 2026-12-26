import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { deleteStorageObjects, isR2Configured } from "@/lib/storage/r2";
import { logAudit, requireAdminApi } from "@/modules/auth/session";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const upload = await prisma.fileUpload.findUnique({ where: { id } });
  if (!upload) {
    return NextResponse.json({ error: "Upload not found" }, { status: 404 });
  }

  if (isR2Configured()) {
    await deleteStorageObjects([upload.storageKey]);
  }

  await prisma.fileUpload.update({
    where: { id },
    data: {
      status: "DELETED",
      deletedAt: new Date(),
      expiresAt: new Date(),
    },
  });

  if (upload.shareLinkId) {
    await prisma.shareLink.update({
      where: { id: upload.shareLinkId },
      data: { isRevoked: true },
    });
  }

  await logAudit({
    adminId: auth.admin.adminId,
    action: "UPLOAD_MARKED_DELETED",
    target: upload.safeOriginalName,
    headers: request.headers,
  });

  return NextResponse.json({ ok: true });
}
