import { PrismaClient } from "@prisma/client";
import { CATEGORIES, TOOLS } from "../src/lib/catalog";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding categories...");
  const categoryIdMap = new Map<string, string>();

  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        route: cat.route,
        icon: cat.icon,
        sortOrder: cat.sortOrder,
        nameEn: cat.name.en,
        nameHi: cat.name.hi,
        descriptionEn: cat.description.en,
        descriptionHi: cat.description.hi,
      },
      create: {
        slug: cat.slug,
        route: cat.route,
        icon: cat.icon,
        sortOrder: cat.sortOrder,
        isEnabled: true,
        nameEn: cat.name.en,
        nameHi: cat.name.hi,
        descriptionEn: cat.description.en,
        descriptionHi: cat.description.hi,
      },
    });
    categoryIdMap.set(cat.slug, record.id);
  }

  console.log(`Seeding ${TOOLS.length} tools...`);
  for (let i = 0; i < TOOLS.length; i++) {
    const tool = TOOLS[i];
    const categoryId = categoryIdMap.get(tool.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing categoryId for ${tool.categorySlug}`);
    }

    await prisma.tool.upsert({
      where: { slug: tool.slug },
      update: {
        categoryId,
        engineType: tool.engineType,
        phase: tool.phase,
        isPopular: Boolean(tool.isPopular),
        isDeferred: Boolean(tool.isDeferred),
        maxFileSizeMb: tool.maxFileSizeMb,
        sortOrder: i + 1,
        titleEn: tool.name.en,
        titleHi: tool.name.hi,
        descriptionEn: tool.description.en,
        descriptionHi: tool.description.hi,
      },
      create: {
        slug: tool.slug,
        categoryId,
        engineType: tool.engineType,
        phase: tool.phase,
        isPopular: Boolean(tool.isPopular),
        isEnabled: tool.isEnabled,
        isDeferred: Boolean(tool.isDeferred),
        maxFileSizeMb: tool.maxFileSizeMb,
        sortOrder: i + 1,
        titleEn: tool.name.en,
        titleHi: tool.name.hi,
        descriptionEn: tool.description.en,
        descriptionHi: tool.description.hi,
      },
    });
  }

  console.log("Seeding default site settings...");
  const defaultSettings = [
    { key: "maintenance_mode", value: { enabled: false } },
    { key: "global_max_upload_mb", value: { value: 50 } },
    { key: "allowed_expirations_hours", value: { values: [1, 6, 24, 72, 168] } },
    { key: "default_result_retention_hours", value: { value: 2 } },
  ];

  for (const setting of defaultSettings) {
    await prisma.siteSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  console.log("Seeding default AdSetting (disabled until approval)...");
  await prisma.adSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      adsEnabled: false,
      publisherId: null,
      adsTxt: "",
      slotConfig: {
        "homepage-below-hero": false,
        "homepage-mid": false,
        "directory-mid": false,
        "tool-below-intro": false,
        "tool-below-content": false,
        "footer-banner": false,
      },
    },
  });

  console.log("Seeding default SEO metadata...");
  await prisma.seoMetadata.upsert({
    where: { path: "/" },
    update: {},
    create: {
      path: "/",
      titleEn: "ALL IN ONE — Every Digital Tool. One Simple Platform.",
      titleHi: "ALL IN ONE — हर डिजिटल टूल। एक आसान प्लेटफॉर्म।",
      descriptionEn:
        "Free, zero-registration digital tools for file transfer, PDFs, images, passport photos, print sheets, and calculators in English and Hindi.",
      descriptionHi:
        "बिना रजिस्ट्रेशन के फ़ाइल ट्रांसफ़र, PDF, इमेज, पासपोर्ट फोटो, प्रिंट शीट और कैलकुलेटर — English और हिंदी में।",
      noIndex: false,
    },
  });

  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
