import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { verifyPassword } from "@/lib/security/password";
import { adsSettingsSchema } from "@/lib/validation/admin";
import { logAudit, requireAdminApi } from "@/modules/auth/session";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const setting = await prisma.adSetting.findUnique({ where: { id: "default" } });
  return NextResponse.json({
    ads: setting ?? {
      id: "default",
      adsEnabled: false,
      publisherId: null,
      adsTxt: "",
      slotConfig: {
        "homepage-below-hero": false,
        "homepage-mid": false,
        "directory-mid": false,
        "tool-below-intro": false,
        "tool-below-content": false,
        "footer-banner": false,
      },
    },
  });
}

export async function PUT(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = adsSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const adminRecord = await prisma.admin.findUnique({
    where: { id: auth.admin.adminId },
    select: { passwordHash: true },
  });
  if (!adminRecord || !(await verifyPassword(adminRecord.passwordHash, parsed.data.confirmPassword))) {
    return NextResponse.json(
      { error: "Password confirmation failed." },
      { status: 403 },
    );
  }

  const updated = await prisma.adSetting.upsert({
    where: { id: "default" },
    update: {
      adsEnabled: parsed.data.adsEnabled,
      publisherId: parsed.data.publisherId || null,
      adsTxt: parsed.data.adsTxt,
      slotConfig: parsed.data.slotConfig,
    },
    create: {
      id: "default",
      adsEnabled: parsed.data.adsEnabled,
      publisherId: parsed.data.publisherId || null,
      adsTxt: parsed.data.adsTxt,
      slotConfig: parsed.data.slotConfig,
    },
  });

  await logAudit({
    adminId: auth.admin.adminId,
    action: "AD_SETTINGS_UPDATED",
    target: "default",
    metadata: { adsEnabled: updated.adsEnabled, publisherId: updated.publisherId },
    headers: request.headers,
  });

  return NextResponse.json({ ads: updated });
}
