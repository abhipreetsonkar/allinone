import type { MetadataRoute } from "next";
import { getToolsByCategory } from "@/lib/catalog";

const STATIC_PATHS = [
  "",
  "/tools",
  "/file-transfer",
  "/pdf-tools",
  "/image-tools",
  "/passport-photo",
  "/printing-tools",
  "/document-tools",
  "/calculators",
  "/utilities",
  "/about",
  "/contact",
  "/privacy-policy",
  "/terms",
  "/disclaimer",
  "/cookie-policy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.APP_URL || "https://example.com").replace(/\/$/, "");
  const pdfPaths = getToolsByCategory("pdf-tools").map((t) => `/pdf-tools/${t.slug}`);
  const imgPaths = getToolsByCategory("image-tools")
    .filter((t) => !t.isDeferred)
    .map((t) => `/image-tools/${t.slug}`);

  const allPaths = [...STATIC_PATHS, ...pdfPaths, ...imgPaths];
  const entries: MetadataRoute.Sitemap = [];

  for (const p of allPaths) {
    const enUrl = `${baseUrl}${p || "/"}`;
    const hiUrl = `${baseUrl}/hi${p}`;
    entries.push({
      url: enUrl,
      lastModified: new Date(),
      changeFrequency: p === "" ? "weekly" : "monthly",
      priority: p === "" ? 1.0 : p.includes("-tools/") ? 0.7 : 0.8,
      alternates: {
        languages: {
          en: enUrl,
          hi: hiUrl,
        },
      },
    });
    entries.push({
      url: hiUrl,
      lastModified: new Date(),
      changeFrequency: p === "" ? "weekly" : "monthly",
      priority: p === "" ? 0.9 : 0.7,
      alternates: {
        languages: {
          en: enUrl,
          hi: hiUrl,
        },
      },
    });
  }

  return entries;
}
