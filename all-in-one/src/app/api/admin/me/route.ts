import { NextResponse } from "next/server";
import { requireAdminApi } from "@/modules/auth/session";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { checkCsrf: false });
  if (!auth.ok) return auth.response;
  return NextResponse.json({ admin: auth.admin });
}
