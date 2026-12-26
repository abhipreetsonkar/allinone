import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { seoUpdateSchema } from "@/lib/validation/admin";
import { logAudit, requireAdminApi } from "@/modules/auth/session";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const entries = await prisma.seoMetadata.findMany({ orderBy: { path: "asc" } });
  return NextResponse.json({ entries });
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

  const parsed = seoUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const entry = await prisma.seoMetadata.upsert({
    where: { path: parsed.data.path },
    update: {
      titleEn: parsed.data.titleEn,
      titleHi: parsed.data.titleHi,
      descriptionEn: parsed.data.descriptionEn,
      descriptionHi: parsed.data.descriptionHi,
      ogImageUrl: parsed.data.ogImageUrl || null,
      noIndex: parsed.data.noIndex,
    },
    create: {
      path: parsed.data.path,
      titleEn: parsed.data.titleEn,
      titleHi: parsed.data.titleHi,
      descriptionEn: parsed.data.descriptionEn,
      descriptionHi: parsed.data.descriptionHi,
      ogImageUrl: parsed.data.ogImageUrl || null,
      noIndex: parsed.data.noIndex,
    },
  });

  await logAudit({
    adminId: auth.admin.adminId,
    action: "SEO_UPDATED",
    target: entry.path,
    headers: request.headers,
  });

  return NextResponse.json({ entry });
}
