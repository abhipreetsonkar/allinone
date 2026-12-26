import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { checkRateLimit, clearRateLimit } from "@/lib/rate-limit/rateLimit";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { verifyPassword } from "@/lib/security/password";
import { getClientIp, hashIp } from "@/lib/security/tokens";
import { verifyTotpCode } from "@/lib/security/totp";
import { loginSchema } from "@/lib/validation/admin";
import {
  buildAdminCookieOptions,
  createAdminSession,
  logAudit,
} from "@/modules/auth/session";

const GENERIC_ERROR = "Invalid email or password.";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "Cross-origin request rejected" },
      { status: 403 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid email and password." },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const { password, totpCode } = parsed.data;
  const ipHash = hashIp(getClientIp(request.headers)) || "unknown";

  const ipLimit = await checkRateLimit(`admin-login:ip:${ipHash}`, 10, 900);
  const emailLimit = await checkRateLimit(`admin-login:email:${email}`, 5, 900);

  if (!ipLimit.allowed || !emailLimit.allowed) {
    await logAudit({
      action: "ADMIN_LOGIN_RATE_LIMITED",
      target: email,
      headers: request.headers,
    });
    return NextResponse.json(
      { error: "Too many login attempts. Please wait 15 minutes and try again." },
      { status: 429 },
    );
  }

  try {
    const admin = await prisma.admin.findUnique({ where: { email } });
    if (!admin) {
      await logAudit({
        action: "ADMIN_LOGIN_FAILED",
        target: email,
        metadata: { reason: "unknown_email" },
        headers: request.headers,
      });
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
    }

    const passwordOk = await verifyPassword(admin.passwordHash, password);
    if (!passwordOk) {
      await logAudit({
        adminId: admin.id,
        action: "ADMIN_LOGIN_FAILED",
        target: email,
        metadata: { reason: "invalid_password" },
        headers: request.headers,
      });
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
    }

    if (admin.totpEnabled) {
      if (!totpCode) {
        return NextResponse.json(
          { error: "Enter the 6-digit code from your authenticator app.", requiresTotp: true },
          { status: 401 },
        );
      }
      if (!admin.totpSecret || !verifyTotpCode(admin.totpSecret, totpCode)) {
        await logAudit({
          adminId: admin.id,
          action: "ADMIN_LOGIN_FAILED",
          target: email,
          metadata: { reason: "invalid_totp" },
          headers: request.headers,
        });
        return NextResponse.json(
          { error: "Invalid authenticator code.", requiresTotp: true },
          { status: 401 },
        );
      }
    }

    await clearRateLimit(`admin-login:email:${email}`);

    const { token, expiresAt } = await createAdminSession(admin.id, request.headers);
    await prisma.admin.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    await logAudit({
      adminId: admin.id,
      action: "ADMIN_LOGIN_SUCCESS",
      target: email,
      headers: request.headers,
    });

    const response = NextResponse.json({
      ok: true,
      admin: { email: admin.email, totpEnabled: admin.totpEnabled },
    });
    response.cookies.set({ ...buildAdminCookieOptions(expiresAt), value: token });
    return response;
  } catch (err) {
    console.error("Admin login error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to sign in right now. Check database connectivity." },
      { status: 503 },
    );
  }
}
