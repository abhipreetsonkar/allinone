import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/database/prisma";
import { toolUpdateSchema } from "@/lib/validation/admin";
import { logAudit, requireAdminApi } from "@/modules/auth/session";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = toolUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const existing = await prisma.tool.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Tool not found" }, { status: 404 });
  }

  const { faqEn, faqHi, ...rest } = parsed.data;
  const updated = await prisma.tool.update({
    where: { id },
    data: {
      ...rest,
      ...(faqEn !== undefined
        ? { faqEn: faqEn === null ? Prisma.DbNull : faqEn }
        : {}),
      ...(faqHi !== undefined
        ? { faqHi: faqHi === null ? Prisma.DbNull : faqHi }
        : {}),
    },
    include: {
      category: { select: { id: true, slug: true, nameEn: true, nameHi: true } },
    },
  });

  await logAudit({
    adminId: auth.admin.adminId,
    action: "TOOL_UPDATED",
    target: updated.slug,
    metadata: { isEnabled: updated.isEnabled, maxFileSizeMb: updated.maxFileSizeMb },
    headers: request.headers,
  });

  return NextResponse.json({ tool: updated });
}
