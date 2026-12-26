import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { categoryUpdateSchema } from "@/lib/validation/admin";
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

  const parsed = categoryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  const category = await prisma.category.update({
    where: { id },
    data: parsed.data,
  });

  await logAudit({
    adminId: auth.admin.adminId,
    action: "CATEGORY_UPDATED",
    target: category.slug,
    headers: request.headers,
  });

  return NextResponse.json({ category });
}
