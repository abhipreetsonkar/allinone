import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { buildOtpAuthUri, generateTotpSecret } from "@/lib/security/totp";
import { logAudit, requireAdminApi } from "@/modules/auth/session";

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const secret = generateTotpSecret();
  await prisma.admin.update({
    where: { id: auth.admin.adminId },
    data: { totpSecret: secret, totpEnabled: false },
  });

  await logAudit({
    adminId: auth.admin.adminId,
    action: "TOTP_SETUP_INITIATED",
    headers: request.headers,
  });

  return NextResponse.json({
    secret,
    otpauthUri: buildOtpAuthUri(auth.admin.email, secret),
  });
}
