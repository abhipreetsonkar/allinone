import sharp from "sharp";
import { PDFDocument } from "pdf-lib";

export interface ProcessedOutput {
  buffer: Buffer;
  filename: string;
  mimeType: string;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(Math.max(Math.round(num), min), max);
}

export async function processImageTool(
  toolSlug: string,
  inputs: { buffer: Buffer; name: string }[],
  options: Record<string, unknown> = {},
): Promise<ProcessedOutput> {
  if (inputs.length === 0) {
    throw new Error("At least one image file is required.");
  }

  const primary = inputs[0].buffer;
  const baseName = inputs[0].name.replace(/\.[^.]+$/, "") || "image";

  switch (toolSlug) {
    case "resize-image": {
      const width = options.width ? clampInt(options.width, 16, 8000, 1200) : undefined;
      const height = options.height ? clampInt(options.height, 16, 8000, 1200) : undefined;
      const maintainAspect = options.maintainAspect !== false;
      const quality = clampInt(options.quality, 10, 100, 85);

      const meta = await sharp(primary).metadata();
      const buffer = await sharp(primary)
        .rotate()
        .resize({
          width,
          height,
          fit: maintainAspect ? "inside" : "fill",
          withoutEnlargement: false,
        })
        .toFormat(meta.format === "png" ? "png" : meta.format === "webp" ? "webp" : "jpeg", {
          quality,
        })
        .toBuffer();

      const outExt = meta.format === "png" ? "png" : meta.format === "webp" ? "webp" : "jpg";
      const outMime =
        outExt === "png" ? "image/png" : outExt === "webp" ? "image/webp" : "image/jpeg";
      return { buffer, filename: `${baseName}-resized.${outExt}`, mimeType: outMime };
    }

    case "crop-image": {
      const meta = await sharp(primary).rotate().metadata();
      const srcW = meta.width ?? 100;
      const srcH = meta.height ?? 100;
      const left = clampInt(options.left, 0, Math.max(0, srcW - 1), 0);
      const top = clampInt(options.top, 0, Math.max(0, srcH - 1), 0);
      const width = clampInt(options.width, 1, srcW - left, srcW - left);
      const height = clampInt(options.height, 1, srcH - top, srcH - top);

      const buffer = await sharp(primary)
        .rotate()
        .extract({ left, top, width, height })
        .jpeg({ quality: 90 })
        .toBuffer();
      return { buffer, filename: `${baseName}-cropped.jpg`, mimeType: "image/jpeg" };
    }

    case "compress-image": {
      const quality = clampInt(options.quality, 10, 95, 70);
      const targetFormat =
        options.format === "webp" ? "webp" : options.format === "png" ? "png" : "jpeg";

      let pipeline = sharp(primary).rotate();
      if (options.maxWidth) {
        pipeline = pipeline.resize({
          width: clampInt(options.maxWidth, 100, 6000, 1920),
          withoutEnlargement: true,
        });
      }

      const buffer =
        targetFormat === "webp"
          ? await pipeline.webp({ quality }).toBuffer()
          : targetFormat === "png"
            ? await pipeline.png({ compressionLevel: 9, palette: true, quality }).toBuffer()
            : await pipeline.jpeg({ quality, mozjpeg: true }).toBuffer();

      const outExt = targetFormat === "jpeg" ? "jpg" : targetFormat;
      const outMime = `image/${targetFormat}`;
      return { buffer, filename: `${baseName}-compressed.${outExt}`, mimeType: outMime };
    }

    case "jpg-to-png": {
      const buffer = await sharp(primary).rotate().png({ compressionLevel: 6 }).toBuffer();
      return { buffer, filename: `${baseName}.png`, mimeType: "image/png" };
    }

    case "png-to-jpg": {
      const quality = clampInt(options.quality, 20, 100, 90);
      const buffer = await sharp(primary)
        .rotate()
        .flatten({ background: { r: 255, g: 255, b: 255 } })
        .jpeg({ quality, mozjpeg: true })
        .toBuffer();
      return { buffer, filename: `${baseName}.jpg`, mimeType: "image/jpeg" };
    }

    case "webp-converter": {
      const quality = clampInt(options.quality, 20, 100, 82);
      const target =
        options.targetFormat === "jpg"
          ? "jpeg"
          : options.targetFormat === "png"
            ? "png"
            : "webp";
      const buffer =
        target === "webp"
          ? await sharp(primary).rotate().webp({ quality }).toBuffer()
          : target === "png"
            ? await sharp(primary).rotate().png().toBuffer()
            : await sharp(primary)
                .rotate()
                .flatten({ background: { r: 255, g: 255, b: 255 } })
                .jpeg({ quality })
                .toBuffer();
      const outExt = target === "jpeg" ? "jpg" : target;
      return { buffer, filename: `${baseName}.${outExt}`, mimeType: `image/${target}` };
    }

    case "watermark-image": {
      const text = String(options.text || "ALL IN ONE").slice(0, 60);
      const opacity = Math.min(Math.max(Number(options.opacity ?? 0.35), 0.1), 0.9);
      const meta = await sharp(primary).rotate().metadata();
      const w = meta.width ?? 800;
      const h = meta.height ?? 600;
      const fontSize = Math.max(18, Math.round(Math.min(w, h) * 0.06));

      const overlaySvg = Buffer.from(
        `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
          <text x="50%" y="50%" font-family="sans-serif" font-size="${fontSize}" font-weight="700"
            fill="rgba(255,255,255,${opacity})" stroke="rgba(15,23,42,${opacity * 0.8})"
            stroke-width="1" text-anchor="middle" dominant-baseline="middle"
            transform="rotate(-24 ${w / 2} ${h / 2})">${escapeXml(text)}</text>
        </svg>`,
      );

      const buffer = await sharp(primary)
        .rotate()
        .composite([{ input: overlaySvg, gravity: "center" }])
        .jpeg({ quality: 90 })
        .toBuffer();
      return { buffer, filename: `${baseName}-watermarked.jpg`, mimeType: "image/jpeg" };
    }

    case "image-dpi-info": {
      const meta = await sharp(primary).metadata();
      const report = {
        fileName: inputs[0].name,
        format: meta.format ?? "unknown",
        widthPx: meta.width ?? null,
        heightPx: meta.height ?? null,
        dpi: meta.density ?? 72,
        colorSpace: meta.space ?? "unknown",
        channels: meta.channels ?? null,
        hasAlpha: Boolean(meta.hasAlpha),
        sizeBytes: primary.length,
        estimatedPrintInches:
          meta.width && meta.height
            ? {
                width: Number((meta.width / (meta.density || 72)).toFixed(2)),
                height: Number((meta.height / (meta.density || 72)).toFixed(2)),
              }
            : null,
      };
      return {
        buffer: Buffer.from(JSON.stringify(report, null, 2), "utf8"),
        filename: `${baseName}-dpi-info.json`,
        mimeType: "application/json",
      };
    }

    case "flip-image": {
      const direction = options.direction === "vertical" ? "vertical" : "horizontal";
      const pipeline = sharp(primary).rotate();
      const buffer =
        direction === "vertical"
          ? await pipeline.flip().jpeg({ quality: 92 }).toBuffer()
          : await pipeline.flop().jpeg({ quality: 92 }).toBuffer();
      return { buffer, filename: `${baseName}-flipped.jpg`, mimeType: "image/jpeg" };
    }

    case "rotate-image": {
      const angle = clampInt(options.angle, -360, 360, 90);
      const buffer = await sharp(primary)
        .rotate(angle, { background: { r: 255, g: 255, b: 255, alpha: 1 } })
        .jpeg({ quality: 92 })
        .toBuffer();
      return { buffer, filename: `${baseName}-rotated.jpg`, mimeType: "image/jpeg" };
    }

    case "image-to-pdf": {
      const pdfDoc = await PDFDocument.create();
      for (const item of inputs) {
        const jpegBuf = await sharp(item.buffer)
          .rotate()
          .flatten({ background: { r: 255, g: 255, b: 255 } })
          .jpeg({ quality: 90 })
          .toBuffer();
        const embedded = await pdfDoc.embedJpg(jpegBuf);
        const page = pdfDoc.addPage([embedded.width, embedded.height]);
        page.drawImage(embedded, {
          x: 0,
          y: 0,
          width: embedded.width,
          height: embedded.height,
        });
      }
      const pdfBytes = await pdfDoc.save();
      return {
        buffer: Buffer.from(pdfBytes),
        filename: `${baseName}-images.pdf`,
        mimeType: "application/pdf",
      };
    }

    default:
      throw new Error(`Unsupported image tool: ${toolSlug}`);
  }
}
