import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { categoryCreateSchema } from "@/lib/validation/admin";
import { logAudit, requireAdminApi } from "@/modules/auth/session";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    include: { _count: { select: { tools: true } } },
  });

  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = categoryCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const existing = await prisma.category.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) {
    return NextResponse.json({ error: "Category slug already exists" }, { status: 409 });
  }

  const category = await prisma.category.create({ data: parsed.data });
  await logAudit({
    adminId: auth.admin.adminId,
    action: "CATEGORY_CREATED",
    target: category.slug,
    headers: request.headers,
  });

  return NextResponse.json({ category }, { status: 201 });
}
