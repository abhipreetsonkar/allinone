import type { ToolDef } from "@/lib/catalog";

const PDF_SLUGS = new Set([
  "merge-pdf",
  "split-pdf",
  "compress-pdf",
  "rotate-pdf",
  "pdf-to-jpg",
  "jpg-to-pdf",
  "watermark-pdf",
  "page-numbers-pdf",
  "extract-pdf-pages",
  "reorder-pdf-pages",
  "pdf-metadata-viewer",
  "protect-pdf",
]);

const IMAGE_SLUGS = new Set([
  "resize-image",
  "crop-image",
  "compress-image",
  "jpg-to-png",
  "png-to-jpg",
  "webp-converter",
  "watermark-image",
  "image-dpi-info",
  "flip-image",
  "rotate-image",
  "image-to-pdf",
]);

export function getToolHref(tool: ToolDef): string {
  if (tool.categorySlug === "file-transfer") return "/file-transfer";
  if (PDF_SLUGS.has(tool.slug)) return `/pdf-tools/${tool.slug}`;
  if (IMAGE_SLUGS.has(tool.slug)) return `/image-tools/${tool.slug}`;
  if (tool.categorySlug === "passport-photo") return "/passport-photo";
  if (tool.categorySlug === "printing-tools") return "/printing-tools";
  if (tool.categorySlug === "calculators") return `/calculators#${tool.slug}`;
  if (tool.categorySlug === "utilities") return `/utilities#${tool.slug}`;
  return "/tools";
}
