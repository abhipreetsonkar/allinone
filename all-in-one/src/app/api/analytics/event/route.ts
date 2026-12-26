import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/database/prisma";
import { checkRateLimit } from "@/lib/rate-limit/rateLimit";
import { getClientIp, hashIp } from "@/lib/security/tokens";

const eventSchema = z.object({
  toolSlug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  locale: z.enum(["en", "hi"]).default("en"),
  eventType: z.enum(["view", "success", "fail"]).default("view"),
});

export async function POST(request: Request) {
  const ipHash = hashIp(getClientIp(request.headers)) || "unknown";
  const rate = await checkRateLimit(`usage:${ipHash}`, 120, 60);
  if (!rate.allowed) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  try {
    await prisma.usageEvent.upsert({
      where: {
        toolSlug_locale_eventType_dayBucket: {
          toolSlug: parsed.data.toolSlug,
          locale: parsed.data.locale,
          eventType: parsed.data.eventType,
          dayBucket: today,
        },
      },
      update: { count: { increment: 1 } },
      create: {
        toolSlug: parsed.data.toolSlug,
        locale: parsed.data.locale,
        eventType: parsed.data.eventType,
        dayBucket: today,
        count: 1,
      },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 202 });
  }
}
