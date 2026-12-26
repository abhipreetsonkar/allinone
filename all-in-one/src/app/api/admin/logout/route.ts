import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  ADMIN_COOKIE_NAME,
  logAudit,
  revokeCurrentSession,
} from "@/modules/auth/session";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "Cross-origin request rejected" },
      { status: 403 },
    );
  }

  const adminId = await revokeCurrentSession();
  if (adminId) {
    await logAudit({
      adminId,
      action: "ADMIN_LOGOUT",
      headers: request.headers,
    });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
