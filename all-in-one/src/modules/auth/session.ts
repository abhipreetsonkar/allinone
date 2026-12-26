import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/database/prisma";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  generateOpaqueToken,
  getClientIp,
  hashIp,
  sha256Hex,
} from "@/lib/security/tokens";

export const ADMIN_COOKIE_NAME = "aio_admin_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 12; // 12 hours

export interface AuthenticatedAdmin {
  adminId: string;
  email: string;
  totpEnabled: boolean;
  sessionId: string;
}

export async function createAdminSession(
  adminId: string,
  headers: Headers,
): Promise<{ token: string; expiresAt: Date }> {
  const token = generateOpaqueToken(32);
  const tokenHash = sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  const ipHash = hashIp(getClientIp(headers));
  const userAgent = (headers.get("user-agent") || "").slice(0, 250) || null;

  await prisma.adminSession.create({
    data: {
      adminId,
      tokenHash,
      ipHash,
      userAgent,
      expiresAt,
    },
  });

  return { token, expiresAt };
}

export function buildAdminCookieOptions(expiresAt: Date) {
  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

export async function getAdminFromToken(
  token: string | undefined,
): Promise<AuthenticatedAdmin | null> {
  if (!token || token.length < 20) return null;

  const tokenHash = sha256Hex(token);
  const session = await prisma.adminSession.findUnique({
    where: { tokenHash },
    include: {
      admin: {
        select: { id: true, email: true, totpEnabled: true },
      },
    },
  });

  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.adminSession.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  return {
    adminId: session.admin.id,
    email: session.admin.email,
    totpEnabled: session.admin.totpEnabled,
    sessionId: session.id,
  };
}

export async function getCurrentAdmin(): Promise<AuthenticatedAdmin | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    return await getAdminFromToken(token);
  } catch {
    return null;
  }
}

export async function requireAdminPage(): Promise<AuthenticatedAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  return admin;
}

export type AdminApiAuthResult =
  | { ok: true; admin: AuthenticatedAdmin }
  | { ok: false; response: NextResponse };

export async function requireAdminApi(
  request: Request,
  options?: { checkCsrf?: boolean },
): Promise<AdminApiAuthResult> {
  const shouldCheckCsrf =
    options?.checkCsrf !== false &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(request.method.toUpperCase());

  if (shouldCheckCsrf && !verifyCsrfOrigin(request)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Cross-origin request rejected" },
        { status: 403 },
      ),
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  let admin: AuthenticatedAdmin | null = null;
  try {
    admin = await getAdminFromToken(token);
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication service unavailable" },
        { status: 503 },
      ),
    };
  }

  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return { ok: true, admin };
}

export async function revokeCurrentSession(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;

  const tokenHash = sha256Hex(token);
  try {
    const existing = await prisma.adminSession.findUnique({
      where: { tokenHash },
      select: { id: true, adminId: true },
    });
    if (existing) {
      await prisma.adminSession.delete({ where: { id: existing.id } });
      return existing.adminId;
    }
  } catch {
    // ignore if already removed or DB unreachable during logout
  }
  return null;
}

export async function logAudit(params: {
  adminId?: string | null;
  action: string;
  target?: string | null;
  metadata?: Prisma.InputJsonValue;
  headers?: Headers;
}): Promise<void> {
  try {
    const ipHash = params.headers ? hashIp(getClientIp(params.headers)) : null;
    await prisma.auditLog.create({
      data: {
        adminId: params.adminId ?? null,
        action: params.action,
        target: params.target ?? null,
        metadata: params.metadata ?? undefined,
        ipHash,
      },
    });
  } catch {
    // Never crash core request flow on audit write failure, but log action name safely
    console.error("Audit log write failed for action:", params.action);
  }
}
