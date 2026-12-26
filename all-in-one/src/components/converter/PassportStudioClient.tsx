"use client";

import { Download, Printer, UploadCloud } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/i18n/routing";
import {
  computeSheetLayout,
  convertUnitToMm,
  mmToPoints,
  mmToPx,
  PHOTO_PRESETS,
} from "@/lib/passport/presets";

interface PassportStudioClientProps {
  locale: Locale;
  defaultTab?: "single" | "sheet";
}

type BgOption = "none" | "#ffffff" | "#dbeafe" | "#e5e7eb";

export function PassportStudioClient({
  locale,
  defaultTab = "single",
}: PassportStudioClientProps) {
  const hi = locale === "hi";
  const fileRef = useRef<HTMLInputElement | null>(null);
  const singleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sheetCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [tab, setTab] = useState<"single" | "sheet">(defaultTab);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [presetId, setPresetId] = useState("indian-passport");
  const [customUnit, setCustomUnit] = useState<"mm" | "cm" | "in" | "px">("mm");
  const [customW, setCustomW] = useState(35);
  const [customH, setCustomH] = useState(45);
  const [zoom, setZoom] = useState(1.1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [bgColor, setBgColor] = useState<BgOption>("none");
  const [bgTolerance, setBgTolerance] = useState(28);
  const [showGuide, setShowGuide] = useState(true);
  const [sheetType, setSheetType] = useState<"4x6" | "a4">("4x6");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">("landscape");
  const [gapMm, setGapMm] = useState(3);
  const [marginMm, setMarginMm] = useState(4);
  const [copies, setCopies] = useState(6);
  const [cutLines, setCutLines] = useState(true);
  const [busy, setBusy] = useState(false);

  const activeDims = useMemo(() => {
    if (presetId === "custom") {
      return {
        widthMm: Math.min(200, Math.max(10, convertUnitToMm(customW, customUnit, 300))),
        heightMm: Math.min(200, Math.max(10, convertUnitToMm(customH, customUnit, 300))),
      };
    }
    const preset = PHOTO_PRESETS.find((p) => p.id === presetId) ?? PHOTO_PRESETS[0];
    return { widthMm: preset.widthMm, heightMm: preset.heightMm };
  }, [presetId, customW, customH, customUnit]);

  const layout = useMemo(
    () =>
      computeSheetLayout({
        sheet: sheetType,
        photoWidthMm: activeDims.widthMm,
        photoHeightMm: activeDims.heightMm,
        marginMm,
        gapMm,
        orientation,
      }),
    [sheetType, activeDims, marginMm, gapMm, orientation],
  );

  function handleFilePick(file: File | undefined) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImageEl(img);
      setOffsetX(0);
      setOffsetY(0);
      setZoom(1.05);
      setRotation(0);
    };
    img.src = url;
  }

  function renderSingleCanvas(targetW: number, targetH: number, withGuide: boolean): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;

    ctx.fillStyle = bgColor === "none" ? "#ffffff" : bgColor;
    ctx.fillRect(0, 0, targetW, targetH);

    if (imageEl) {
      ctx.save();
      ctx.translate(targetW / 2 + (offsetX / 100) * targetW, targetH / 2 + (offsetY / 100) * targetH);
      ctx.rotate((rotation * Math.PI) / 180);
      const coverScale = Math.max(targetW / imageEl.width, targetH / imageEl.height) * zoom;
      const dw = imageEl.width * coverScale;
      const dh = imageEl.height * coverScale;
      ctx.drawImage(imageEl, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      // Optional manual plain-background color replacement sampled from top corners
      if (bgColor !== "none") {
        const imgData = ctx.getImageData(0, 0, targetW, targetH);
        const data = imgData.data;
        const sampleR = data[0];
        const sampleG = data[1];
        const sampleB = data[2];
        const hex = bgColor.replace("#", "");
        const targetR = parseInt(hex.slice(0, 2), 16);
        const targetG = parseInt(hex.slice(2, 4), 16);
        const targetB = parseInt(hex.slice(4, 6), 16);
        const threshSq = (bgTolerance * 2.5) ** 2;

        for (let i = 0; i < data.length; i += 4) {
          const dr = data[i] - sampleR;
          const dg = data[i + 1] - sampleG;
          const db = data[i + 2] - sampleB;
          if (dr * dr + dg * dg + db * db <= threshSq) {
            data[i] = targetR;
            data[i + 1] = targetG;
            data[i + 2] = targetB;
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
    }

    if (withGuide) {
      ctx.strokeStyle = "rgba(2, 132, 199, 0.75)";
      ctx.lineWidth = Math.max(1.5, targetW * 0.008);
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(
        targetW / 2,
        targetH * 0.44,
        targetW * 0.31,
        targetH * 0.32,
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }

    return canvas;
  }

  // Update live preview canvases cleanly
  useEffect(() => {
    const preview = singleCanvasRef.current;
    if (!preview) return;
    const w = 280;
    const h = Math.round((activeDims.heightMm / activeDims.widthMm) * w);
    preview.width = w;
    preview.height = h;
    const ctx = preview.getContext("2d");
    if (!ctx) return;
    const rendered = renderSingleCanvas(w, h, showGuide && Boolean(imageEl));
    ctx.drawImage(rendered, 0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageEl, activeDims, zoom, offsetX, offsetY, rotation, bgColor, bgTolerance, showGuide]);

  useEffect(() => {
    const preview = sheetCanvasRef.current;
    if (!preview || tab !== "sheet") return;
    const scale = 4; // px per mm preview
    preview.width = Math.round(layout.sheetWidthMm * scale);
    preview.height = Math.round(layout.sheetHeightMm * scale);
    const ctx = preview.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, preview.width, preview.height);

    const tile = renderSingleCanvas(
      Math.round(activeDims.widthMm * scale),
      Math.round(activeDims.heightMm * scale),
      false,
    );

    const drawCount = Math.min(copies, layout.maxCopies);
    let placed = 0;
    for (let r = 0; r < layout.rows && placed < drawCount; r++) {
      for (let c = 0; c < layout.cols && placed < drawCount; c++) {
        const x = (layout.offsetXMm + c * (layout.photoWidthMm + layout.gapMm)) * scale;
        const y = (layout.offsetYMm + r * (layout.photoHeightMm + layout.gapMm)) * scale;
        ctx.drawImage(tile, x, y);
        if (cutLines) {
          ctx.strokeStyle = "#cbd5e1";
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, tile.width, tile.height);
        }
        placed++;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, imageEl, layout, copies, cutLines, activeDims, zoom, offsetX, offsetY, rotation, bgColor, bgTolerance]);

  async function downloadSingleImage(format: "jpeg" | "png") {
    if (!imageEl) return;
    const wPx = mmToPx(activeDims.widthMm, 300);
    const hPx = mmToPx(activeDims.heightMm, 300);
    const full = renderSingleCanvas(wPx, hPx, false);
    const url = full.toDataURL(`image/${format}`, 0.95);
    const a = document.createElement("a");
    a.href = url;
    a.download = `passport-${Math.round(activeDims.widthMm)}x${Math.round(activeDims.heightMm)}mm-300dpi.${format === "jpeg" ? "jpg" : "png"}`;
    a.click();
  }

  async function downloadSheetPdf() {
    if (!imageEl) return;
    setBusy(true);
    try {
      const tileW = mmToPx(activeDims.widthMm, 300);
      const tileH = mmToPx(activeDims.heightMm, 300);
      const tileCanvas = renderSingleCanvas(tileW, tileH, false);
      const jpgDataUrl = tileCanvas.toDataURL("image/jpeg", 0.95);
      const jpgBytes = await fetch(jpgDataUrl).then((r) => r.arrayBuffer());

      const pdfDoc = await PDFDocument.create();
      const pageW = mmToPoints(layout.sheetWidthMm);
      const pageH = mmToPoints(layout.sheetHeightMm);
      const photoW = mmToPoints(layout.photoWidthMm);
      const photoH = mmToPoints(layout.photoHeightMm);
      const page = pdfDoc.addPage([pageW, pageH]);
      const embedded = await pdfDoc.embedJpg(jpgBytes);

      const drawCount = Math.min(copies, layout.maxCopies);
      let placed = 0;
      for (let r = 0; r < layout.rows && placed < drawCount; r++) {
        for (let c = 0; c < layout.cols && placed < drawCount; c++) {
          const xMm = layout.offsetXMm + c * (layout.photoWidthMm + layout.gapMm);
          const yMmFromTop = layout.offsetYMm + r * (layout.photoHeightMm + layout.gapMm);
          const xPt = mmToPoints(xMm);
          const yPt = pageH - mmToPoints(yMmFromTop + layout.photoHeightMm);

          page.drawImage(embedded, { x: xPt, y: yPt, width: photoW, height: photoH });
          if (cutLines) {
            page.drawRectangle({
              x: xPt,
              y: yPt,
              width: photoW,
              height: photoH,
              borderWidth: 0.5,
              borderOpacity: 0.45,
            });
          }
          placed++;
        }
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `passport-sheet-${sheetType}-${drawCount}copies-300dpi.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111c30] sm:p-7">
      {/* Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setTab("single")}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              tab === "single"
                ? "bg-[#0f2744] text-white dark:bg-sky-500 dark:text-slate-950"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            {hi ? "पासपोर्ट फोटो एडिटर" : "Single Passport Photo"}
          </button>
          <button
            type="button"
            onClick={() => setTab("sheet")}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              tab === "sheet"
                ? "bg-[#0f2744] text-white dark:bg-sky-500 dark:text-slate-950"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            {hi ? "4×6 / A4 प्रिंट शीट" : "4×6 / A4 Print Sheet"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl border border-sky-300 bg-sky-50 px-4 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200"
        >
          <UploadCloud className="h-4 w-4" />
          {imageEl
            ? hi
              ? "दूसरी फोटो चुनें"
              : "Change Photo"
            : hi
              ? "पोर्ट्रेट फोटो चुनें"
              : "Choose Portrait Photo"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => handleFilePick(e.target.files?.[0])}
        />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-4 lg:col-span-6">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? "फोटो प्रीसेट चुनें" : "Photo Size Preset"}
            </label>
            <select
              value={presetId}
              onChange={(e) => setPresetId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {PHOTO_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {hi ? p.labelHi : p.labelEn}
                </option>
              ))}
            </select>
          </div>

          {presetId === "custom" && (
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                value={customW}
                onChange={(e) => setCustomW(Number(e.target.value))}
                placeholder="W"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="number"
                value={customH}
                onChange={(e) => setCustomH(Number(e.target.value))}
                placeholder="H"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <select
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value as "mm" | "cm" | "in" | "px")}
                className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="mm">mm</option>
                <option value="cm">cm</option>
                <option value="in">inch</option>
                <option value="px">px</option>
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? `ज़ूम (${zoom.toFixed(2)}x)` : `Zoom (${zoom.toFixed(2)}x)`}
              <input
                type="range"
                min={0.7}
                max={3}
                step={0.02}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="mt-1.5 w-full"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? `रोटेट (${rotation}°)` : `Rotate (${rotation}°)`}
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={rotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                className="mt-1.5 w-full"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? "क्षैतिज स्थिति" : "Horizontal Shift"}
              <input
                type="range"
                min={-40}
                max={40}
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="mt-1.5 w-full"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? "लंबवत स्थिति" : "Vertical Shift"}
              <input
                type="range"
                min={-40}
                max={40}
                value={offsetY}
                onChange={(e) => setOffsetY(Number(e.target.value))}
                className="mt-1.5 w-full"
              />
            </label>
          </div>

          <div className="space-y-2 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/60">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi
                ? "बैकग्राउंड कलर (सादे बैकग्राउंड के लिए मैनुअल फ़िल)"
                : "Background Color (Manual Plain-Background Fill)"}
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { v: "none", label: hi ? "मूल" : "Original" },
                  { v: "#ffffff", label: hi ? "सफ़ेद" : "White" },
                  { v: "#dbeafe", label: hi ? "हल्का नीला" : "Light Blue" },
                  { v: "#e5e7eb", label: hi ? "हल्का ग्रे" : "Light Grey" },
                ] as { v: BgOption; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => setBgColor(opt.v)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    bgColor === opt.v
                      ? "border-sky-600 bg-sky-50 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200"
                      : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {bgColor !== "none" && (
              <label className="block pt-1 text-[11px] text-slate-600 dark:text-slate-400">
                {hi ? `समान रंग टॉलरेंस: ${bgTolerance}` : `Color match tolerance: ${bgTolerance}`}
                <input
                  type="range"
                  min={5}
                  max={65}
                  value={bgTolerance}
                  onChange={(e) => setBgTolerance(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
            )}
          </div>

          {tab === "sheet" && (
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <div>
                <label className="text-xs font-semibold">{hi ? "शीट साइज़" : "Sheet Size"}</label>
                <select
                  value={sheetType}
                  onChange={(e) => setSheetType(e.target.value as "4x6" | "a4")}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="4x6">4×6 Inch</option>
                  <option value="a4">A4 (210×297 mm)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">{hi ? "ओरिएंटेशन" : "Orientation"}</label>
                <select
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value as "portrait" | "landscape")}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="landscape">{hi ? "लैंडस्केप" : "Landscape"}</option>
                  <option value="portrait">{hi ? "पोर्ट्रेट" : "Portrait"}</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">
                  {hi ? `कॉपी (अधिकतम ${layout.maxCopies})` : `Copies (max ${layout.maxCopies})`}
                </label>
                <input
                  type="number"
                  min={1}
                  max={layout.maxCopies}
                  value={Math.min(copies, layout.maxCopies)}
                  onChange={(e) => setCopies(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">{hi ? "गैप (मिमी)" : "Gap (mm)"}</label>
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={gapMm}
                  onChange={(e) => setGapMm(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">{hi ? "मार्जिन (मिमी)" : "Margin (mm)"}</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={marginMm}
                  onChange={(e) => setMarginMm(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <label className="flex items-center gap-2 pt-5 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={cutLines}
                  onChange={(e) => setCutLines(e.target.checked)}
                />
                {hi ? "कटिंग लाइन" : "Cutting guides"}
              </label>
            </div>
          )}

          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <input
              type="checkbox"
              checked={showGuide}
              onChange={(e) => setShowGuide(e.target.checked)}
            />
            {hi ? "फेस गाइड ओवल दिखाएं" : "Show face alignment guide"}
          </label>
        </div>

        {/* Live Preview & Export */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/50 lg:col-span-6">
          <div className={tab === "single" ? "block" : "hidden"}>
            <canvas
              ref={singleCanvasRef}
              className="max-h-80 w-auto rounded-lg border border-slate-300 bg-white shadow-sm"
            />
            <p className="mt-2 text-center text-xs text-slate-500">
              {Math.round(activeDims.widthMm)}×{Math.round(activeDims.heightMm)} mm ·{" "}
              {mmToPx(activeDims.widthMm, 300)}×{mmToPx(activeDims.heightMm, 300)} px @ 300 DPI
            </p>
          </div>

          <div className={tab === "sheet" ? "block text-center" : "hidden"}>
            <canvas
              ref={sheetCanvasRef}
              className="mx-auto max-h-80 max-w-full rounded-lg border border-slate-300 bg-white shadow-sm"
            />
            <p className="mt-2 text-xs text-slate-500">
              {layout.sheetWidthMm.toFixed(1)}×{layout.sheetHeightMm.toFixed(1)} mm ·{" "}
              {Math.min(copies, layout.maxCopies)} {hi ? "फ़ोटो" : "photos"} ({layout.cols}×{layout.rows} grid)
            </p>
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {tab === "single" ? (
              <>
                <button
                  type="button"
                  disabled={!imageEl}
                  onClick={() => downloadSingleImage("jpeg")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f2744] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1e3a8a] disabled:opacity-40 dark:bg-sky-500 dark:text-slate-950"
                >
                  <Download className="h-3.5 w-3.5" />
                  {hi ? "JPG डाउनलोड (300 DPI)" : "Download JPG (300 DPI)"}
                </button>
                <button
                  type="button"
                  disabled={!imageEl}
                  onClick={() => downloadSingleImage("png")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  PNG
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={!imageEl || busy}
                onClick={downloadSheetPdf}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
              >
                <Printer className="h-4 w-4" />
                {busy
                  ? hi
                    ? "PDF बन रही है..."
                    : "Generating PDF..."
                  : hi
                    ? "प्रिंट-रेडी PDF डाउनलोड करें"
                    : "Download Print-Ready PDF"}
              </button>
            )}
          </div>

          <p className="mt-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
            {hi
              ? "फोटो आपके ब्राउज़र में ही प्रोसेस होती है। प्रिंट करते समय \"Actual Size / 100%\" चुनें।"
              : "Photos process locally inside your browser for privacy. Print PDF at \"Actual Size / 100%\"."}
          </p>
        </div>
      </div>
    </div>
  );
}
