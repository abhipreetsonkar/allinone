import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { verifyTotpCode } from "@/lib/security/totp";
import { totpVerifySchema } from "@/lib/validation/admin";
import { logAudit, requireAdminApi } from "@/modules/auth/session";

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = totpVerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid 6-digit code." }, { status: 400 });
  }

  const admin = await prisma.admin.findUnique({
    where: { id: auth.admin.adminId },
    select: { totpSecret: true },
  });

  if (!admin?.totpSecret || !verifyTotpCode(admin.totpSecret, parsed.data.code)) {
    return NextResponse.json({ error: "Invalid verification code." }, { status: 400 });
  }

  await prisma.admin.update({
    where: { id: auth.admin.adminId },
    data: { totpEnabled: true },
  });

  await logAudit({
    adminId: auth.admin.adminId,
    action: "TOTP_ENABLED",
    headers: request.headers,
  });

  return NextResponse.json({ ok: true, totpEnabled: true });
}
