import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireAdminApi } from "@/modules/auth/session";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim().slice(0, 80);

  const logs = await prisma.auditLog.findMany({
    where: query
      ? {
          OR: [
            { action: { contains: query, mode: "insensitive" } },
            { target: { contains: query, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: 150,
    include: { admin: { select: { email: true } } },
  });

  return NextResponse.json({ logs });
}
