"use client";

import JsBarcode from "jsbarcode";
import { Check, Copy, Download, RefreshCw } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/i18n/routing";

export function UtilitiesClient({ locale }: { locale: Locale }) {
  const hi = locale === "hi";

  // 1. QR Generator
  const [qrInput, setQrInput] = useState("https://example.com");
  const [qrDataUrl, setQrDataUrl] = useState("");
  useEffect(() => {
    let active = true;
    const val = qrInput.trim() || "ALL IN ONE";
    QRCode.toDataURL(val, { width: 260, margin: 2, color: { dark: "#0f2744", light: "#ffffff" } })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [qrInput]);

  // 2. Barcode Generator
  const barcodeRef = useRef<SVGSVGElement | null>(null);
  const [barcodeValue, setBarcodeValue] = useState("AIO-2026-001");
  const [barcodeFormat, setBarcodeFormat] = useState<"CODE128" | "EAN13" | "UPC">("CODE128");
  const [barcodeError, setBarcodeError] = useState<string | null>(null);
  useEffect(() => {
    if (!barcodeRef.current) return;
    try {
      JsBarcode(barcodeRef.current, barcodeValue.trim() || "123456", {
        format: barcodeFormat,
        lineColor: "#0f172a",
        width: 2,
        height: 64,
        displayValue: true,
      });
      // Reset error state safely inside async microtask
      queueMicrotask(() => setBarcodeError(null));
    } catch {
      queueMicrotask(() =>
        setBarcodeError(
          hi
            ? "इस बारकोड फ़ॉर्मैट के लिए मान अमान्य है।"
            : "Value does not match the selected barcode format (e.g., EAN13 needs 12–13 digits).",
        ),
      );
    }
  }, [barcodeValue, barcodeFormat, hi]);

  function downloadBarcodeSvg() {
    if (!barcodeRef.current) return;
    const xml = new XMLSerializer().serializeToString(barcodeRef.current);
    const blob = new Blob([xml], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `barcode-${barcodeFormat.toLowerCase()}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  // 3–5. Text tools (Word Counter, Character Counter, Case Converter)
  const [text, setText] = useState("");
  const textStats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = text.length;
    const charsNoSpace = text.replace(/\s/g, "").length;
    const sentences = trimmed ? trimmed.split(/[.!?।]+/).filter((s) => s.trim()).length : 0;
    const readMinutes = Math.max(words === 0 ? 0 : 1, Math.ceil(words / 200));
    return { words, chars, charsNoSpace, sentences, readMinutes };
  }, [text]);

  function transformCase(mode: "upper" | "lower" | "title" | "sentence" | "camel" | "snake") {
    switch (mode) {
      case "upper":
        setText(text.toUpperCase());
        break;
      case "lower":
        setText(text.toLowerCase());
        break;
      case "title":
        setText(text.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()));
        break;
      case "sentence":
        setText(
          text
            .toLowerCase()
            .replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase()),
        );
        break;
      case "camel": {
        const words = text.trim().toLowerCase().split(/[\s_-]+/);
        setText(
          words
            .map((w, i) => (i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)))
            .join(""),
        );
        break;
      }
      case "snake":
        setText(text.trim().toLowerCase().replace(/[\s-]+/g, "_"));
        break;
    }
  }

  // 6. JSON Formatter
  const [jsonInput, setJsonInput] = useState('{"name":"ALL IN ONE","tools":50}');
  const [jsonError, setJsonError] = useState<string | null>(null);
  function formatJson(minify: boolean) {
    try {
      const parsed = JSON.parse(jsonInput);
      setJsonInput(JSON.stringify(parsed, null, minify ? 0 : 2));
      setJsonError(null);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : "Invalid JSON");
    }
  }

  // 7. Secure Password Generator
  const [pwLen, setPwLen] = useState(16);
  const [useUpper, setUseUpper] = useState(true);
  const [useNums, setUseNums] = useState(true);
  const [useSyms, setUseSyms] = useState(true);
  const [password, setPassword] = useState("");
  const [copiedPw, setCopiedPw] = useState(false);

  function generatePassword() {
    let chars = "abcdefghijklmnopqrstuvwxyz";
    if (useUpper) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (useNums) chars += "0123456789";
    if (useSyms) chars += "!@#$%^&*()-_=+[]{}?";
    const buf = new Uint32Array(pwLen);
    crypto.getRandomValues(buf);
    let out = "";
    for (let i = 0; i < pwLen; i++) {
      out += chars[buf[i] % chars.length];
    }
    setPassword(out);
    setCopiedPw(false);
  }

  async function copyPassword() {
    if (!password) return;
    await navigator.clipboard.writeText(password).catch(() => {});
    setCopiedPw(true);
    setTimeout(() => setCopiedPw(false), 1800);
  }

  return (
    <div className="space-y-8">
      {/* QR Generator */}
      <section
        id="qr-generator"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]"
      >
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {hi ? "QR कोड जनरेटर" : "QR Code Generator"}
        </h2>
        <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex-1 space-y-3">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {hi ? "URL, टेक्स्ट, फोन या Wi-Fi विवरण" : "URL, text, phone, or Wi-Fi string"}
            </label>
            <textarea
              rows={3}
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            {qrDataUrl && (
              <a
                href={qrDataUrl}
                download="all-in-one-qr.png"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e3a8a] dark:bg-sky-500 dark:text-slate-950"
              >
                <Download className="h-3.5 w-3.5" />
                {hi ? "PNG डाउनलोड करें" : "Download PNG"}
              </a>
            )}
          </div>
          {qrDataUrl && (
            <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt="Generated QR code" className="h-40 w-40" />
            </div>
          )}
        </div>
      </section>

      {/* Barcode Generator */}
      <section
        id="barcode-generator"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]"
      >
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {hi ? "बारकोड जनरेटर" : "Barcode Generator"}
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <input
            value={barcodeValue}
            onChange={(e) => setBarcodeValue(e.target.value)}
            className="flex-1 min-w-48 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <select
            value={barcodeFormat}
            onChange={(e) => setBarcodeFormat(e.target.value as "CODE128" | "EAN13" | "UPC")}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="CODE128">CODE128</option>
            <option value="EAN13">EAN13</option>
            <option value="UPC">UPC</option>
          </select>
          <button
            type="button"
            onClick={downloadBarcodeSvg}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f2744] px-4 py-2 text-xs font-semibold text-white dark:bg-sky-500 dark:text-slate-950"
          >
            <Download className="h-3.5 w-3.5" />
            SVG
          </button>
        </div>
        {barcodeError && (
          <p className="mt-2 text-xs text-red-600 dark:text-red-400">{barcodeError}</p>
        )}
        <div className="mt-4 inline-block rounded-xl border border-slate-200 bg-white p-3">
          <svg ref={barcodeRef} />
        </div>
      </section>

      {/* Word / Character / Case Tools */}
      <section
        id="word-counter"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]"
      >
        <h2 id="character-counter" className="text-xl font-bold text-slate-900 dark:text-white">
          {hi
            ? "वर्ड काउंटर, कैरेक्टर काउंटर और केस कन्वर्टर"
            : "Word Counter, Character Counter & Case Converter"}
        </h2>
        <textarea
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={hi ? "यहाँ टेक्स्ट टाइप या पेस्ट करें..." : "Type or paste your text here..."}
          className="mt-4 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-900/60">
            <p className="text-xl font-bold">{textStats.words}</p>
            <p className="text-xs text-slate-500">{hi ? "शब्द" : "Words"}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-900/60">
            <p className="text-xl font-bold">{textStats.chars}</p>
            <p className="text-xs text-slate-500">{hi ? "अक्षर" : "Characters"}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-900/60">
            <p className="text-xl font-bold">{textStats.charsNoSpace}</p>
            <p className="text-xs text-slate-500">{hi ? "बिना स्पेस" : "No spaces"}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-900/60">
            <p className="text-xl font-bold">{textStats.sentences}</p>
            <p className="text-xs text-slate-500">{hi ? "वाक्य" : "Sentences"}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-900/60">
            <p className="text-xl font-bold">{textStats.readMinutes}m</p>
            <p className="text-xs text-slate-500">{hi ? "पढ़ने का समय" : "Read time"}</p>
          </div>
        </div>
        <div id="case-converter" className="mt-4 flex flex-wrap gap-2">
          {(
            [
              ["upper", "UPPERCASE"],
              ["lower", "lowercase"],
              ["title", "Title Case"],
              ["sentence", "Sentence case"],
              ["camel", "camelCase"],
              ["snake", "snake_case"],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => transformCase(mode)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* JSON Formatter */}
      <section
        id="json-formatter"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]"
      >
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {hi ? "JSON फ़ॉर्मेटर और वैलिडेटर" : "JSON Formatter & Validator"}
        </h2>
        <textarea
          rows={6}
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          className="mt-4 w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
        />
        {jsonError && (
          <p className="mt-2 text-xs text-red-600 dark:text-red-400">{jsonError}</p>
        )}
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => formatJson(false)}
            className="rounded-lg bg-[#0f2744] px-4 py-2 text-xs font-semibold text-white dark:bg-sky-500 dark:text-slate-950"
          >
            {hi ? "फ़ॉर्मेट करें" : "Format / Prettify"}
          </button>
          <button
            type="button"
            onClick={() => formatJson(true)}
            className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-slate-700"
          >
            {hi ? "मिनिफ़ाई करें" : "Minify"}
          </button>
        </div>
      </section>

      {/* Secure Password Generator */}
      <section
        id="password-generator"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]"
      >
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {hi ? "सुरक्षित पासवर्ड जनरेटर" : "Secure Password Generator"}
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2 text-xs font-semibold">
            {hi ? `लंबाई: ${pwLen}` : `Length: ${pwLen}`}
            <input
              type="range"
              min={8}
              max={48}
              value={pwLen}
              onChange={(e) => setPwLen(Number(e.target.value))}
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={useUpper} onChange={(e) => setUseUpper(e.target.checked)} />
            A-Z
          </label>
          <label className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={useNums} onChange={(e) => setUseNums(e.target.checked)} />
            0-9
          </label>
          <label className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={useSyms} onChange={(e) => setUseSyms(e.target.checked)} />
            !@#$
          </label>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            readOnly
            value={password}
            placeholder={hi ? "जनरेट बटन दबाएं" : "Click Generate"}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <button
            type="button"
            onClick={generatePassword}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0f2744] px-4 py-2.5 text-xs font-semibold text-white dark:bg-sky-500 dark:text-slate-950"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {hi ? "जनरेट करें" : "Generate"}
          </button>
          <button
            type="button"
            disabled={!password}
            onClick={copyPassword}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold disabled:opacity-40 dark:border-slate-700"
          >
            {copiedPw ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedPw ? (hi ? "कॉपी हुआ" : "Copied") : hi ? "कॉपी" : "Copy"}
          </button>
        </div>
      </section>
    </div>
  );
}
