import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getCategoryBySlug, TOOLS } from "@/lib/catalog";
import { prisma } from "@/lib/database/prisma";
import { checkRateLimit } from "@/lib/rate-limit/rateLimit";
import {
  generateOpaqueToken,
  getClientIp,
  hashIp,
  sha256Hex,
} from "@/lib/security/tokens";
import {
  createPresignedUploadUrl,
  isR2Configured,
} from "@/lib/storage/r2";
import {
  ALLOWED_EXTENSIONS,
  extractSafeExtension,
  generateStorageKey,
  isAllowedExtension,
  sanitizeFilename,
} from "@/lib/validation/files";
import { createJobSchema } from "@/lib/validation/jobs";
import { getTransferLimits } from "@/modules/files/settings";

export async function POST(request: Request) {
  const ipHash = hashIp(getClientIp(request.headers)) || "unknown";
  const rate = await checkRateLimit(`job-create:${ipHash}`, 30, 600);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many conversion requests. Please wait a few minutes." },
      { status: 429 },
    );
  }

  if (!isR2Configured()) {
    return NextResponse.json(
      {
        error:
          "Private file storage (Cloudflare R2) is not configured yet. Add R2_* keys in .env to run server conversions.",
      },
      { status: 503 },
    );
  }

  const limits = await getTransferLimits();
  if (limits.maintenanceMode) {
    return NextResponse.json(
      { error: "Tools are temporarily paused for maintenance." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = createJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid conversion request." }, { status: 400 });
  }

  const catalogTool = TOOLS.find((t) => t.slug === parsed.data.toolSlug);
  if (!catalogTool || !catalogTool.isEnabled || catalogTool.isDeferred) {
    return NextResponse.json({ error: "Tool not available." }, { status: 404 });
  }

  const maxBytes = Math.min(catalogTool.maxFileSizeMb, limits.maxUploadMb) * 1024 * 1024;
  const uploadPlans: {
    key: string;
    name: string;
    extension: string;
    contentType: string;
    uploadUrl: string;
  }[] = [];

  for (const f of parsed.data.files) {
    const safeName = sanitizeFilename(f.name);
    const ext = extractSafeExtension(safeName);
    if (!isAllowedExtension(ext)) {
      return NextResponse.json(
        { error: `File type ".${ext || "unknown"}" is not permitted.` },
        { status: 400 },
      );
    }
    if (f.sizeBytes <= 0 || f.sizeBytes > maxBytes) {
      return NextResponse.json(
        { error: `"${safeName}" exceeds the ${Math.round(maxBytes / 1024 / 1024)} MB limit.` },
        { status: 400 },
      );
    }
    const key = generateStorageKey("uploads", ext);
    const contentType = ALLOWED_EXTENSIONS[ext];
    const uploadUrl = await createPresignedUploadUrl({
      key,
      contentType,
      expiresInSeconds: 600,
    });
    uploadPlans.push({ key, name: safeName, extension: ext, contentType, uploadUrl });
  }

  // Ensure DB tool row exists
  let dbTool = await prisma.tool.findUnique({ where: { slug: catalogTool.slug } });
  if (!dbTool) {
    const catDef = getCategoryBySlug(catalogTool.categorySlug);
    const dbCat = catDef
      ? await prisma.category.findUnique({ where: { slug: catDef.slug } })
      : null;
    if (!dbCat) {
      return NextResponse.json(
        { error: "Database not seeded yet. Run npm run db:seed." },
        { status: 503 },
      );
    }
    dbTool = await prisma.tool.create({
      data: {
        slug: catalogTool.slug,
        categoryId: dbCat.id,
        engineType: catalogTool.engineType,
        phase: catalogTool.phase,
        isEnabled: catalogTool.isEnabled,
        isDeferred: Boolean(catalogTool.isDeferred),
        maxFileSizeMb: catalogTool.maxFileSizeMb,
        titleEn: catalogTool.name.en,
        titleHi: catalogTool.name.hi,
        descriptionEn: catalogTool.description.en,
        descriptionHi: catalogTool.description.hi,
      },
    });
  } else if (!dbTool.isEnabled) {
    return NextResponse.json(
      { error: "This tool is currently disabled by the administrator." },
      { status: 403 },
    );
  }

  const accessToken = generateOpaqueToken(32);
  const accessTokenHash = sha256Hex(accessToken);
  const expiresAt = new Date(Date.now() + 2 * 3600 * 1000);

  const job = await prisma.conversionJob.create({
    data: {
      accessTokenHash,
      toolId: dbTool.id,
      status: "QUEUED",
      options: (parsed.data.options ?? {}) as Prisma.InputJsonValue,
      inputKeys: uploadPlans.map((u) => ({
        key: u.key,
        name: u.name,
        extension: u.extension,
      })),
      expiresAt,
    },
  });

  return NextResponse.json({
    jobId: job.id,
    jobToken: accessToken,
    uploads: uploadPlans.map(({ name, contentType, uploadUrl }) => ({
      name,
      contentType,
      uploadUrl,
    })),
  });
}
