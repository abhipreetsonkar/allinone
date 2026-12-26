import { execFile } from "child_process";
import { promises as fs } from "fs";
import path from "path";
import { promisify } from "util";
import JSZip from "jszip";
import { PDFDocument, rgb, StandardFonts, degrees } from "pdf-lib";
import sharp from "sharp";
import type { ProcessedOutput } from "./imageProcessor";

const execFileAsync = promisify(execFile);

export function parsePageSelection(spec: string, totalPages: number): number[] {
  const cleaned = spec.trim();
  if (!cleaned) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }
  const indices: number[] = [];
  const parts = cleaned.split(",").map((p) => p.trim()).filter(Boolean);

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Math.max(1, Number(rangeMatch[1]));
      const end = Math.min(totalPages, Number(rangeMatch[2]));
      for (let p = start; p <= end; p++) {
        indices.push(p - 1);
      }
      continue;
    }
    if (/^\d+$/.test(part)) {
      const pageNum = Number(part);
      if (pageNum >= 1 && pageNum <= totalPages) {
        indices.push(pageNum - 1);
      }
    }
  }

  return indices.length > 0
    ? indices
    : Array.from({ length: totalPages }, (_, i) => i);
}

export async function processPdfTool(
  toolSlug: string,
  inputs: { buffer: Buffer; name: string }[],
  options: Record<string, unknown> = {},
  workDir: string,
): Promise<ProcessedOutput> {
  if (inputs.length === 0) {
    throw new Error("At least one input file is required.");
  }
  const baseName = inputs[0].name.replace(/\.[^.]+$/, "") || "document";

  switch (toolSlug) {
    case "merge-pdf": {
      if (inputs.length < 2) {
        throw new Error("Upload at least 2 PDF files to merge.");
      }
      const merged = await PDFDocument.create();
      for (const item of inputs) {
        const doc = await PDFDocument.load(item.buffer, { ignoreEncryption: false });
        const copied = await merged.copyPages(doc, doc.getPageIndices());
        for (const page of copied) merged.addPage(page);
      }
      return {
        buffer: Buffer.from(await merged.save()),
        filename: "merged-document.pdf",
        mimeType: "application/pdf",
      };
    }

    case "split-pdf": {
      const src = await PDFDocument.load(inputs[0].buffer);
      const count = src.getPageCount();
      if (count <= 1) {
        return {
          buffer: Buffer.from(await src.save()),
          filename: `${baseName}-page-1.pdf`,
          mimeType: "application/pdf",
        };
      }
      const zip = new JSZip();
      for (let i = 0; i < count; i++) {
        const single = await PDFDocument.create();
        const [page] = await single.copyPages(src, [i]);
        single.addPage(page);
        zip.file(`${baseName}-page-${i + 1}.pdf`, await single.save());
      }
      return {
        buffer: await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }),
        filename: `${baseName}-split-pages.zip`,
        mimeType: "application/zip",
      };
    }

    case "compress-pdf": {
      const inputPath = path.join(workDir, "input.pdf");
      const outputPath = path.join(workDir, "compressed.pdf");
      await fs.writeFile(inputPath, inputs[0].buffer);

      const level =
        options.quality === "low"
          ? "/screen"
          : options.quality === "high"
            ? "/printer"
            : "/ebook";

      try {
        await execFileAsync(
          "gs",
          [
            "-sDEVICE=pdfwrite",
            "-dCompatibilityLevel=1.4",
            `-dPDFSETTINGS=${level}`,
            "-dNOPAUSE",
            "-dQUIET",
            "-dBATCH",
            `-sOutputFile=${outputPath}`,
            inputPath,
          ],
          { timeout: 55_000 },
        );
        const compressed = await fs.readFile(outputPath);
        return {
          buffer: compressed,
          filename: `${baseName}-compressed.pdf`,
          mimeType: "application/pdf",
        };
      } catch {
        // Safe fallback using pdf-lib object stream compression if ghostscript binary is absent
        const doc = await PDFDocument.load(inputs[0].buffer);
        const saved = await doc.save({ useObjectStreams: true });
        return {
          buffer: Buffer.from(saved),
          filename: `${baseName}-compressed.pdf`,
          mimeType: "application/pdf",
        };
      }
    }

    case "rotate-pdf": {
      const angle = [90, 180, 270].includes(Number(options.angle))
        ? Number(options.angle)
        : 90;
      const doc = await PDFDocument.load(inputs[0].buffer);
      for (const page of doc.getPages()) {
        const current = page.getRotation().angle;
        page.setRotation(degrees((current + angle) % 360));
      }
      return {
        buffer: Buffer.from(await doc.save()),
        filename: `${baseName}-rotated.pdf`,
        mimeType: "application/pdf",
      };
    }

    case "pdf-to-jpg": {
      const inputPath = path.join(workDir, "input.pdf");
      const outPrefix = path.join(workDir, "page");
      await fs.writeFile(inputPath, inputs[0].buffer);

      await execFileAsync("pdftoppm", ["-jpeg", "-r", "150", inputPath, outPrefix], {
        timeout: 55_000,
      });

      const entries = (await fs.readdir(workDir))
        .filter((f) => f.startsWith("page-") && f.endsWith(".jpg"))
        .sort();
      if (entries.length === 0) {
        throw new Error("Could not render PDF pages to JPG.");
      }
      if (entries.length === 1) {
        return {
          buffer: await fs.readFile(path.join(workDir, entries[0])),
          filename: `${baseName}-page-1.jpg`,
          mimeType: "image/jpeg",
        };
      }
      const zip = new JSZip();
      for (const entry of entries) {
        zip.file(entry, await fs.readFile(path.join(workDir, entry)));
      }
      return {
        buffer: await zip.generateAsync({ type: "nodebuffer" }),
        filename: `${baseName}-pages-jpg.zip`,
        mimeType: "application/zip",
      };
    }

    case "jpg-to-pdf": {
      const pdfDoc = await PDFDocument.create();
      for (const item of inputs) {
        const jpg = await sharp(item.buffer)
          .rotate()
          .flatten({ background: { r: 255, g: 255, b: 255 } })
          .jpeg({ quality: 90 })
          .toBuffer();
        const img = await pdfDoc.embedJpg(jpg);
        const page = pdfDoc.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      }
      return {
        buffer: Buffer.from(await pdfDoc.save()),
        filename: `${baseName}.pdf`,
        mimeType: "application/pdf",
      };
    }

    case "watermark-pdf": {
      const text = String(options.text || "CONFIDENTIAL").slice(0, 60);
      const opacity = Math.min(Math.max(Number(options.opacity ?? 0.25), 0.08), 0.85);
      const doc = await PDFDocument.load(inputs[0].buffer);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);

      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        const size = Math.max(20, Math.round(Math.min(width, height) * 0.08));
        page.drawText(text, {
          x: width * 0.15,
          y: height * 0.45,
          size,
          font,
          color: rgb(0.4, 0.45, 0.55),
          opacity,
          rotate: degrees(32),
        });
      }
      return {
        buffer: Buffer.from(await doc.save()),
        filename: `${baseName}-watermarked.pdf`,
        mimeType: "application/pdf",
      };
    }

    case "page-numbers-pdf": {
      const doc = await PDFDocument.load(inputs[0].buffer);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const total = pages.length;

      pages.forEach((page, idx) => {
        const { width } = page.getSize();
        const label = `${idx + 1} / ${total}`;
        const textWidth = font.widthOfTextAtSize(label, 10);
        page.drawText(label, {
          x: width / 2 - textWidth / 2,
          y: 20,
          size: 10,
          font,
          color: rgb(0.25, 0.3, 0.38),
        });
      });

      return {
        buffer: Buffer.from(await doc.save()),
        filename: `${baseName}-numbered.pdf`,
        mimeType: "application/pdf",
      };
    }

    case "extract-pdf-pages":
    case "reorder-pdf-pages": {
      const src = await PDFDocument.load(inputs[0].buffer);
      const indices = parsePageSelection(
        String(options.pages || ""),
        src.getPageCount(),
      );
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, indices);
      for (const page of copied) out.addPage(page);
      const suffix = toolSlug === "extract-pdf-pages" ? "extracted" : "reordered";
      return {
        buffer: Buffer.from(await out.save()),
        filename: `${baseName}-${suffix}.pdf`,
        mimeType: "application/pdf",
      };
    }

    case "pdf-metadata-viewer": {
      const doc = await PDFDocument.load(inputs[0].buffer);
      const report = {
        fileName: inputs[0].name,
        pageCount: doc.getPageCount(),
        title: doc.getTitle() ?? null,
        author: doc.getAuthor() ?? null,
        subject: doc.getSubject() ?? null,
        creator: doc.getCreator() ?? null,
        producer: doc.getProducer() ?? null,
        creationDate: doc.getCreationDate()?.toISOString() ?? null,
        modificationDate: doc.getModificationDate()?.toISOString() ?? null,
        sizeBytes: inputs[0].buffer.length,
      };
      return {
        buffer: Buffer.from(JSON.stringify(report, null, 2), "utf8"),
        filename: `${baseName}-metadata.json`,
        mimeType: "application/json",
      };
    }

    case "protect-pdf": {
      const password = String(options.password || "");
      if (password.length < 4) {
        throw new Error("Password must be at least 4 characters long.");
      }
      const inputPath = path.join(workDir, "input.pdf");
      const outputPath = path.join(workDir, "protected.pdf");
      await fs.writeFile(inputPath, inputs[0].buffer);

      await execFileAsync(
        "qpdf",
        ["--encrypt", password, password, "256", "--", inputPath, outputPath],
        { timeout: 45_000 },
      );

      return {
        buffer: await fs.readFile(outputPath),
        filename: `${baseName}-protected.pdf`,
        mimeType: "application/pdf",
      };
    }

    default:
      throw new Error(`Unsupported PDF tool: ${toolSlug}`);
  }
}
