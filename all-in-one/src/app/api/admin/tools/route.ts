import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireAdminApi } from "@/modules/auth/session";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const tools = await prisma.tool.findMany({
    orderBy: [{ sortOrder: "asc" }, { titleEn: "asc" }],
    include: {
      category: { select: { id: true, slug: true, nameEn: true, nameHi: true } },
    },
  });

  return NextResponse.json({ tools });
}
