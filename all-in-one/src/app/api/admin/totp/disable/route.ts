import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { verifyPassword } from "@/lib/security/password";
import { confirmPasswordSchema } from "@/lib/validation/admin";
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

  const parsed = confirmPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Password confirmation required." }, { status: 400 });
  }

  const admin = await prisma.admin.findUnique({
    where: { id: auth.admin.adminId },
    select: { passwordHash: true },
  });

  if (!admin || !(await verifyPassword(admin.passwordHash, parsed.data.confirmPassword))) {
    return NextResponse.json({ error: "Password confirmation failed." }, { status: 403 });
  }

  await prisma.admin.update({
    where: { id: auth.admin.adminId },
    data: { totpEnabled: false, totpSecret: null },
  });

  await logAudit({
    adminId: auth.admin.adminId,
    action: "TOTP_DISABLED",
    headers: request.headers,
  });

  return NextResponse.json({ ok: true, totpEnabled: false });
}
