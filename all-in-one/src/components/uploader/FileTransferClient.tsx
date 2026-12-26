"use client";

import {
  Check,
  Copy,
  Download,
  Lock,
  RefreshCw,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { useState } from "react";
import type { Locale } from "@/i18n/routing";
import { UploadZone } from "@/components/uploader/UploadZone";

interface ShareResult {
  shareUrl: string;
  qrDataUrl: string;
  expiresAt: string;
  fileCount: number;
  passwordProtected: boolean;
  maxDownloads: number | null;
  oneTime: boolean;
}

interface FileTransferClientProps {
  locale: Locale;
  maxUploadMb: number;
  allowedExpirationsHours: number[];
}

function formatExpiryOption(hours: number, locale: Locale): string {
  if (hours < 24) {
    return locale === "hi" ? `${hours} घंटे` : `${hours} hour${hours > 1 ? "s" : ""}`;
  }
  const days = Math.round(hours / 24);
  return locale === "hi" ? `${days} दिन` : `${days} day${days > 1 ? "s" : ""}`;
}

export function FileTransferClient({
  locale,
  maxUploadMb,
  allowedExpirationsHours,
}: FileTransferClientProps) {
  const hi = locale === "hi";
  const [files, setFiles] = useState<File[]>([]);
  const [expiresInHours, setExpiresInHours] = useState<number>(
    allowedExpirationsHours.includes(24) ? 24 : allowedExpirationsHours[0] ?? 24,
  );
  const [password, setPassword] = useState("");
  const [maxDownloads, setMaxDownloads] = useState<string>("");
  const [oneTime, setOneTime] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ShareResult | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleUpload() {
    if (files.length === 0) return;
    setError(null);
    setUploading(true);
    setProgress(5);

    try {
      const initRes = await fetch("/api/transfer/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          files: files.map((f) => ({
            name: f.name,
            sizeBytes: f.size,
            mimeType: f.type || undefined,
          })),
          expiresInHours,
          password: password || undefined,
          maxDownloads: oneTime
            ? 1
            : maxDownloads.trim()
              ? Number(maxDownloads)
              : null,
          oneTime,
        }),
      });

      const initData = (await initRes.json()) as {
        error?: string;
        shareToken?: string;
        uploads?: {
          fileId: string;
          contentType: string;
          uploadUrl: string;
        }[];
      };

      if (!initRes.ok || !initData.shareToken || !initData.uploads) {
        setError(initData.error || (hi ? "अपलोड शुरू नहीं हो सका।" : "Could not start upload."));
        return;
      }

      const step = 80 / initData.uploads.length;
      for (let i = 0; i < initData.uploads.length; i++) {
        const plan = initData.uploads[i];
        const file = files[i];
        const putRes = await fetch(plan.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": plan.contentType },
          body: file,
        });
        if (!putRes.ok) {
          throw new Error(
            hi
              ? `"${file.name}" अपलोड करने में समस्या आई।`
              : `Failed uploading "${file.name}".`,
          );
        }
        setProgress(Math.round(10 + step * (i + 1)));
      }

      const completeRes = await fetch("/api/transfer/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shareToken: initData.shareToken }),
      });

      const completeData = (await completeRes.json()) as ShareResult & { error?: string };
      if (!completeRes.ok || !completeData.shareUrl) {
        setError(
          completeData.error ||
            (hi ? "फ़ाइल सत्यापन विफल हुआ।" : "File verification failed."),
        );
        return;
      }

      setProgress(100);
      setResult(completeData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : hi
            ? "नेटवर्क त्रुटि हुई। पुनः प्रयास करें।"
            : "Network error. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function copyLink() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked
    }
  }

  function resetAll() {
    setFiles([]);
    setPassword("");
    setMaxDownloads("");
    setOneTime(false);
    setProgress(0);
    setResult(null);
    setError(null);
  }

  if (result) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm dark:border-emerald-900/60 dark:bg-[#111c30] sm:p-8">
        <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
          <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={result.qrDataUrl}
              alt={hi ? "फ़ाइल शेयर QR कोड" : "File share QR code"}
              className="h-44 w-44"
            />
            <a
              href={result.qrDataUrl}
              download="all-in-one-share-qr.png"
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              {hi ? "QR डाउनलोड करें" : "Save QR"}
            </a>
          </div>

          <div className="min-w-0 flex-1 space-y-4 text-center md:text-left">
            <div>
              <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {hi ? "शेयर लिंक तैयार है" : "Share link ready"}
              </span>
              <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                {hi
                  ? `${result.fileCount} फ़ाइलें शेयर के लिए तैयार हैं`
                  : `${result.fileCount} file${result.fileCount > 1 ? "s" : ""} ready to transfer`}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {hi ? "एक्सपायर होगा: " : "Expires: "}
                {new Date(result.expiresAt).toLocaleString()}
                {result.oneTime
                  ? hi
                    ? " · वन-टाइम डाउनलोड"
                    : " · One-time download"
                  : result.maxDownloads
                    ? hi
                      ? ` · अधिकतम ${result.maxDownloads} डाउनलोड`
                      : ` · Max ${result.maxDownloads} downloads`
                    : ""}
                {result.passwordProtected
                  ? hi
                    ? " · पासवर्ड सुरक्षित"
                    : " · Password protected"
                  : ""}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                readOnly
                value={result.shareUrl}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0f2744] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1e3a8a] dark:bg-sky-500 dark:text-slate-950"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? (hi ? "कॉपी हुआ" : "Copied") : hi ? "लिंक कॉपी करें" : "Copy link"}
              </button>
            </div>

            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {hi ? "दूसरी फ़ाइल भेजें" : "Send another file"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111c30] sm:p-7">
      <UploadZone
        files={files}
        onFilesChange={(next) => {
          setError(null);
          setFiles(next);
        }}
        multiple
        maxFiles={10}
        maxSizeMb={maxUploadMb}
        label={
          hi
            ? "फ़ाइलें चुनें या यहाँ ड्रैग करें (अधिकतम 10 फ़ाइलें)"
            : "Choose files or drag & drop here (up to 10 files)"
        }
        sublabel={
          hi
            ? `PDF, फोटो, दस्तावेज़, ZIP, ऑडियो/वीडियो · अधिकतम ${maxUploadMb} MB प्रति फ़ाइल (EXE/HTML/SVG ब्लॉक)`
            : `PDF, images, docs, ZIP, media · Max ${maxUploadMb} MB per file (EXE/HTML/SVG blocked)`
        }
        removeLabel={hi ? "हटाएं" : "Remove"}
        onError={(msg) => setError(msg)}
      />

      <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            {hi ? "ऑटो-डिलीट समय" : "Auto-delete after"}
          </label>
          <select
            value={expiresInHours}
            onChange={(e) => setExpiresInHours(Number(e.target.value))}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {allowedExpirationsHours.map((h) => (
              <option key={h} value={h}>
                {formatExpiryOption(h, locale)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3.5 w-3.5" />
              {hi ? "पासवर्ड (वैकल्पिक)" : "Password (optional)"}
            </span>
          </label>
          <input
            type="password"
            minLength={4}
            placeholder={hi ? "कम से कम 4 अक्षर" : "Min 4 characters"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            {hi ? "अधिकतम डाउनलोड" : "Max downloads"}
          </label>
          <input
            type="number"
            min={1}
            max={500}
            disabled={oneTime}
            placeholder={hi ? "असीमित" : "Unlimited"}
            value={oneTime ? "1" : maxDownloads}
            onChange={(e) => setMaxDownloads(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <label className="flex items-center gap-2.5 pt-5 text-sm font-medium text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={oneTime}
            onChange={(e) => setOneTime(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          {hi ? "वन-टाइम लिंक" : "One-time link"}
        </label>
      </div>

      {uploading && (
        <div className="space-y-1.5">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {hi
              ? `प्राइवेट स्टोरेज में अपलोड और सत्यापन... ${progress}%`
              : `Uploading & verifying safely... ${progress}%`}
          </p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          id="transfer-submit-btn"
          type="button"
          disabled={files.length === 0 || uploading}
          onClick={handleUpload}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f2744] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1e3a8a] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          <Upload className="h-4 w-4" />
          {uploading
            ? hi
              ? "अपलोड हो रहा है..."
              : "Uploading..."
            : hi
              ? "लिंक और QR कोड बनाएं"
              : "Create Share Link & QR"}
        </button>

        <p className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400 sm:max-w-sm">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          {hi
            ? "केवल अस्थायी ट्रांसफ़र। बैंकिंग या गोपनीय सरकारी दस्तावेज़ अपलोड न करें।"
            : "Temporary transfers only. Do not upload confidential banking or identity secrets."}
        </p>
      </div>
    </div>
  );
}
