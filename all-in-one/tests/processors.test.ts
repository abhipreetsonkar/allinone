import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import test from "node:test";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { processImageTool } from "../worker/processors/imageProcessor";
import { parsePageSelection, processPdfTool } from "../worker/processors/pdfProcessor";
import {
  computeSheetLayout,
  convertUnitToMm,
  mmToPoints,
  mmToPx,
} from "../src/lib/passport/presets";

async function makeTinyPng(w = 80, h = 60): Promise<Buffer> {
  return sharp({
    create: { width: w, height: h, channels: 3, background: { r: 15, g: 39, b: 68 } },
  })
    .png()
    .toBuffer();
}

async function makeTinyPdf(pageCount = 2): Promise<Buffer> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    doc.addPage([200, 300]);
  }
  return Buffer.from(await doc.save());
}

test("Image processor handles resize, format conversion, DPI info, and image-to-pdf", async () => {
  const png = await makeTinyPng(120, 90);

  const resized = await processImageTool("resize-image", [{ buffer: png, name: "sample.png" }], {
    width: 60,
  });
  const resizedMeta = await sharp(resized.buffer).metadata();
  assert.equal(resizedMeta.width, 60);

  const webp = await processImageTool(
    "webp-converter",
    [{ buffer: png, name: "sample.png" }],
    { targetFormat: "webp" },
  );
  assert.equal(webp.mimeType, "image/webp");

  const dpi = await processImageTool("image-dpi-info", [{ buffer: png, name: "sample.png" }]);
  const dpiJson = JSON.parse(dpi.buffer.toString("utf8")) as { widthPx: number };
  assert.equal(dpiJson.widthPx, 120);

  const asPdf = await processImageTool("image-to-pdf", [{ buffer: png, name: "sample.png" }]);
  const pdfDoc = await PDFDocument.load(asPdf.buffer);
  assert.equal(pdfDoc.getPageCount(), 1);
});

test("PDF processor handles merge, rotate, page numbers, extract, and metadata", async () => {
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), "aio-test-"));
  try {
    const p1 = await makeTinyPdf(1);
    const p2 = await makeTinyPdf(2);

    const merged = await processPdfTool(
      "merge-pdf",
      [
        { buffer: p1, name: "a.pdf" },
        { buffer: p2, name: "b.pdf" },
      ],
      {},
      workDir,
    );
    const mergedDoc = await PDFDocument.load(merged.buffer);
    assert.equal(mergedDoc.getPageCount(), 3);

    const rotated = await processPdfTool(
      "rotate-pdf",
      [{ buffer: p1, name: "a.pdf" }],
      { angle: 90 },
      workDir,
    );
    const rotDoc = await PDFDocument.load(rotated.buffer);
    assert.equal(rotDoc.getPage(0).getRotation().angle, 90);

    const numbered = await processPdfTool(
      "page-numbers-pdf",
      [{ buffer: p2, name: "b.pdf" }],
      {},
      workDir,
    );
    assert.ok(numbered.buffer.length > p2.length);

    const extracted = await processPdfTool(
      "extract-pdf-pages",
      [{ buffer: merged.buffer, name: "m.pdf" }],
      { pages: "1,3" },
      workDir,
    );
    assert.equal((await PDFDocument.load(extracted.buffer)).getPageCount(), 2);

    assert.deepEqual(parsePageSelection("3,1-2", 5), [2, 0, 1]);

    const meta = await processPdfTool(
      "pdf-metadata-viewer",
      [{ buffer: merged.buffer, name: "m.pdf" }],
      {},
      workDir,
    );
    const metaJson = JSON.parse(meta.buffer.toString("utf8")) as { pageCount: number };
    assert.equal(metaJson.pageCount, 3);
  } finally {
    await fs.rm(workDir, { recursive: true, force: true });
  }
});

test("Passport photo math produces exact 300 DPI pixels and A4/4x6 physical sheet grids", () => {
  assert.equal(mmToPx(35, 300), 413);
  assert.equal(mmToPx(45, 300), 531);
  assert.ok(Math.abs(mmToPoints(25.4) - 72) < 0.001);
  assert.ok(Math.abs(convertUnitToMm(2, "in") - 50.8) < 0.001);

  const sheet4x6 = computeSheetLayout({
    sheet: "4x6",
    photoWidthMm: 35,
    photoHeightMm: 45,
    orientation: "landscape",
    marginMm: 4,
    gapMm: 3,
  });
  assert.equal(sheet4x6.cols, 3);
  assert.equal(sheet4x6.rows, 2);
  assert.equal(sheet4x6.maxCopies, 6);

  const sheetA4 = computeSheetLayout({
    sheet: "a4",
    photoWidthMm: 35,
    photoHeightMm: 45,
    orientation: "portrait",
    marginMm: 4,
    gapMm: 3,
  });
  assert.ok(sheetA4.maxCopies >= 25);
});
