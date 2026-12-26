import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { verifyPassword } from "@/lib/security/password";
import { siteSettingsSchema } from "@/lib/validation/admin";
import { logAudit, requireAdminApi } from "@/modules/auth/session";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const [rows, admin] = await Promise.all([
    prisma.siteSetting.findMany(),
    prisma.admin.findUnique({
      where: { id: auth.admin.adminId },
      select: { email: true, totpEnabled: true, lastLoginAt: true },
    }),
  ]);

  const map = new Map<string, unknown>(rows.map((r) => [r.key, r.value]));

  return NextResponse.json({
    settings: {
      maintenanceMode: Boolean(
        (map.get("maintenance_mode") as { enabled?: boolean } | undefined)?.enabled,
      ),
      globalMaxUploadMb:
        (map.get("global_max_upload_mb") as { value?: number } | undefined)?.value ?? 50,
      allowedExpirationsHours:
        (map.get("allowed_expirations_hours") as { values?: number[] } | undefined)?.values ?? [
          1, 6, 24, 72, 168,
        ],
      defaultResultRetentionHours:
        (map.get("default_result_retention_hours") as { value?: number } | undefined)?.value ?? 2,
    },
    admin,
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

  const parsed = siteSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const [currentMaint, currentMax] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { key: "maintenance_mode" } }),
    prisma.siteSetting.findUnique({ where: { key: "global_max_upload_mb" } }),
  ]);

  const prevMaint = Boolean((currentMaint?.value as { enabled?: boolean } | null)?.enabled);
  const prevMax = (currentMax?.value as { value?: number } | null)?.value ?? 50;

  const isSensitive =
    parsed.data.maintenanceMode !== prevMaint ||
    parsed.data.globalMaxUploadMb > prevMax;

  if (isSensitive) {
    if (!parsed.data.confirmPassword) {
      return NextResponse.json(
        { error: "Password confirmation is required for maintenance mode or upload limit increases." },
        { status: 403 },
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
  }

  const sortedExpirations = Array.from(new Set(parsed.data.allowedExpirationsHours)).sort(
    (a, b) => a - b,
  );

  await prisma.$transaction([
    prisma.siteSetting.upsert({
      where: { key: "maintenance_mode" },
      update: { value: { enabled: parsed.data.maintenanceMode } },
      create: { key: "maintenance_mode", value: { enabled: parsed.data.maintenanceMode } },
    }),
    prisma.siteSetting.upsert({
      where: { key: "global_max_upload_mb" },
      update: { value: { value: parsed.data.globalMaxUploadMb } },
      create: { key: "global_max_upload_mb", value: { value: parsed.data.globalMaxUploadMb } },
    }),
    prisma.siteSetting.upsert({
      where: { key: "allowed_expirations_hours" },
      update: { value: { values: sortedExpirations } },
      create: { key: "allowed_expirations_hours", value: { values: sortedExpirations } },
    }),
    prisma.siteSetting.upsert({
      where: { key: "default_result_retention_hours" },
      update: { value: { value: parsed.data.defaultResultRetentionHours } },
      create: {
        key: "default_result_retention_hours",
        value: { value: parsed.data.defaultResultRetentionHours },
      },
    }),
  ]);

  await logAudit({
    adminId: auth.admin.adminId,
    action: "SITE_SETTINGS_UPDATED",
    metadata: {
      maintenanceMode: parsed.data.maintenanceMode,
      globalMaxUploadMb: parsed.data.globalMaxUploadMb,
      defaultResultRetentionHours: parsed.data.defaultResultRetentionHours,
    },
    headers: request.headers,
  });

  return NextResponse.json({
    ok: true,
    settings: {
      maintenanceMode: parsed.data.maintenanceMode,
      globalMaxUploadMb: parsed.data.globalMaxUploadMb,
      allowedExpirationsHours: sortedExpirations,
      defaultResultRetentionHours: parsed.data.defaultResultRetentionHours,
    },
  });
}
