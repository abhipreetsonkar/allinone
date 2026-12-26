"use client";

import { Download, Loader2, Play, RefreshCw } from "lucide-react";
import { useState } from "react";
import type { Locale } from "@/i18n/routing";
import { UploadZone } from "@/components/uploader/UploadZone";

interface ConverterWorkspaceProps {
  toolSlug: string;
  locale: Locale;
  multiple?: boolean;
  accept: string;
  maxSizeMb: number;
}

export function ConverterWorkspace({
  toolSlug,
  locale,
  multiple = false,
  accept,
  maxSizeMb,
}: ConverterWorkspaceProps) {
  const hi = locale === "hi";
  const [files, setFiles] = useState<File[]>([]);
  const [options, setOptions] = useState<Record<string, string | number | boolean>>({
    quality: 75,
    angle: 90,
    width: 1200,
    height: 1200,
    maintainAspect: true,
    direction: "horizontal",
    targetFormat: "webp",
    text: "ALL IN ONE",
    opacity: 0.3,
    pages: "",
    password: "",
    left: 0,
    top: 0,
  });
  const [status, setStatus] = useState<"idle" | "uploading" | "processing" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadName, setDownloadName] = useState<string>("");

  function updateOption(key: string, value: string | number | boolean) {
    setOptions((prev) => ({ ...prev, [key]: value }));
  }

  async function runConversion() {
    if (files.length === 0) return;
    setMessage(null);
    setDownloadUrl(null);
    setStatus("uploading");

    try {
      const createRes = await fetch("/api/jobs/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolSlug,
          files: files.map((f) => ({ name: f.name, sizeBytes: f.size })),
          options,
        }),
      });
      const createData = (await createRes.json()) as {
        error?: string;
        jobId?: string;
        jobToken?: string;
        uploads?: { name: string; contentType: string; uploadUrl: string }[];
      };

      if (!createRes.ok || !createData.jobId || !createData.jobToken || !createData.uploads) {
        setStatus("error");
        setMessage(createData.error || (hi ? "जॉब शुरू नहीं हो सका।" : "Could not create job."));
        return;
      }

      for (let i = 0; i < createData.uploads.length; i++) {
        const plan = createData.uploads[i];
        const putRes = await fetch(plan.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": plan.contentType },
          body: files[i],
        });
        if (!putRes.ok) {
          throw new Error(hi ? "फ़ाइल अपलोड विफल हुआ।" : "File upload failed.");
        }
      }

      const startRes = await fetch(`/api/jobs/${createData.jobId}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: createData.jobToken }),
      });
      const startData = (await startRes.json()) as { error?: string };
      if (!startRes.ok) {
        setStatus("error");
        setMessage(startData.error || (hi ? "प्रोसेसिंग शुरू नहीं हुई।" : "Could not queue job."));
        return;
      }

      setStatus("processing");
      // Poll safely up to 60s
      for (let attempt = 0; attempt < 30; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const pollRes = await fetch(`/api/jobs/${createData.jobId}`, {
          headers: { "x-job-token": createData.jobToken },
        });
        const pollData = (await pollRes.json()) as {
          status?: string;
          errorMessage?: string;
        };
        if (pollData.status === "COMPLETED") {
          const dlRes = await fetch(`/api/jobs/${createData.jobId}/download`, {
            headers: { "x-job-token": createData.jobToken },
          });
          const dlData = (await dlRes.json()) as {
            downloadUrl?: string;
            filename?: string;
            error?: string;
          };
          if (!dlRes.ok || !dlData.downloadUrl) {
            throw new Error(dlData.error || "Download link unavailable.");
          }
          setDownloadUrl(dlData.downloadUrl);
          setDownloadName(dlData.filename || "result");
          setStatus("done");
          return;
        }
        if (pollData.status === "FAILED") {
          throw new Error(pollData.errorMessage || (hi ? "प्रोसेसिंग विफल हुई।" : "Conversion failed."));
        }
      }
      throw new Error(hi ? "प्रोसेसिंग में अधिक समय लग रहा है।" : "Processing timed out. Please try again.");
    } catch (err) {
      setStatus("error");
      setMessage(
        err instanceof Error
          ? err.message
          : hi
            ? "कोई त्रुटि हुई।"
            : "Something went wrong.",
      );
    }
  }

  function resetAll() {
    setFiles([]);
    setStatus("idle");
    setMessage(null);
    setDownloadUrl(null);
  }

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111c30] sm:p-7">
      <UploadZone
        files={files}
        onFilesChange={(next) => {
          setFiles(next);
          setMessage(null);
          setStatus("idle");
        }}
        multiple={multiple}
        maxFiles={multiple ? 15 : 1}
        maxSizeMb={maxSizeMb}
        accept={accept}
        label={
          hi
            ? multiple
              ? "फ़ाइलें चुनें या यहाँ ड्रैग करें"
              : "फ़ाइल चुनें या यहाँ ड्रैग करें"
            : multiple
              ? "Choose files or drag & drop here"
              : "Choose a file or drag & drop here"
        }
        sublabel={
          hi
            ? `अधिकतम ${maxSizeMb} MB प्रति फ़ाइल · प्रोसेसिंग के बाद अस्थायी फ़ाइलें अपने-आप हट जाती हैं`
            : `Max ${maxSizeMb} MB per file · Temporary files are automatically deleted after expiry`
        }
        removeLabel={hi ? "हटाएं" : "Remove"}
        onError={(err) => setMessage(err)}
      />

      {/* Dynamic Tool Controls */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(toolSlug === "compress-image" ||
          toolSlug === "webp-converter" ||
          toolSlug === "png-to-jpg" ||
          toolSlug === "resize-image") && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? `क्वालिटी (${options.quality}%)` : `Quality (${options.quality}%)`}
            </label>
            <input
              type="range"
              min={15}
              max={95}
              value={Number(options.quality)}
              onChange={(e) => updateOption("quality", Number(e.target.value))}
              className="mt-2 w-full"
            />
          </div>
        )}

        {toolSlug === "compress-pdf" && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? "कम्प्रेशन स्तर" : "Compression level"}
            </label>
            <select
              value={String(options.quality)}
              onChange={(e) => updateOption("quality", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="low">{hi ? "छोटा साइज़ (स्क्रीन)" : "Smallest size (screen)"}</option>
              <option value="medium">{hi ? "संतुलित (अनुशंसित)" : "Balanced (recommended)"}</option>
              <option value="high">{hi ? "उच्च क्वालिटी (प्रिंट)" : "High quality (print)"}</option>
            </select>
          </div>
        )}

        {(toolSlug === "resize-image" || toolSlug === "crop-image") && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {hi ? "चौड़ाई (px)" : "Width (px)"}
              </label>
              <input
                type="number"
                min={16}
                max={8000}
                value={Number(options.width)}
                onChange={(e) => updateOption("width", Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {hi ? "ऊँचाई (px)" : "Height (px)"}
              </label>
              <input
                type="number"
                min={16}
                max={8000}
                value={Number(options.height)}
                onChange={(e) => updateOption("height", Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </>
        )}

        {toolSlug === "crop-image" && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {hi ? "बाएँ से ऑफ़सेट (px)" : "Left offset (px)"}
              </label>
              <input
                type="number"
                min={0}
                value={Number(options.left)}
                onChange={(e) => updateOption("left", Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {hi ? "ऊपर से ऑफ़सेट (px)" : "Top offset (px)"}
              </label>
              <input
                type="number"
                min={0}
                value={Number(options.top)}
                onChange={(e) => updateOption("top", Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </>
        )}

        {(toolSlug === "rotate-pdf" || toolSlug === "rotate-image") && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? "रोटेशन कोण" : "Rotation angle"}
            </label>
            <select
              value={String(options.angle)}
              onChange={(e) => updateOption("angle", Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value={90}>90°</option>
              <option value={180}>180°</option>
              <option value={270}>270°</option>
            </select>
          </div>
        )}

        {toolSlug === "flip-image" && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? "फ्लिप दिशा" : "Flip direction"}
            </label>
            <select
              value={String(options.direction)}
              onChange={(e) => updateOption("direction", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="horizontal">{hi ? "क्षैतिज (बाएँ-दाएँ)" : "Horizontal"}</option>
              <option value="vertical">{hi ? "लंबवत (ऊपर-नीचे)" : "Vertical"}</option>
            </select>
          </div>
        )}

        {toolSlug === "webp-converter" && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? "आउटपुट फ़ॉर्मैट" : "Output format"}
            </label>
            <select
              value={String(options.targetFormat)}
              onChange={(e) => updateOption("targetFormat", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="webp">WebP</option>
              <option value="jpg">JPG</option>
              <option value="png">PNG</option>
            </select>
          </div>
        )}

        {(toolSlug === "watermark-pdf" || toolSlug === "watermark-image") && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? "वॉटरमार्क टेक्स्ट" : "Watermark text"}
            </label>
            <input
              type="text"
              maxLength={60}
              value={String(options.text)}
              onChange={(e) => updateOption("text", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        )}

        {(toolSlug === "extract-pdf-pages" || toolSlug === "reorder-pdf-pages") && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? "पेज क्रम (जैसे 1,3-5 ya 2,1)" : "Pages (e.g. 1,3-5 or 2,1)"}
            </label>
            <input
              type="text"
              placeholder="1,2-4"
              value={String(options.pages)}
              onChange={(e) => updateOption("pages", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        )}

        {toolSlug === "protect-pdf" && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {hi ? "PDF पासवर्ड (कम से कम 4 अक्षर)" : "PDF Password (min 4 chars)"}
            </label>
            <input
              type="password"
              minLength={4}
              value={String(options.password)}
              onChange={(e) => updateOption("password", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        )}
      </div>

      {status === "error" && message && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {message}
        </div>
      )}

      {status === "done" && downloadUrl ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <a
            href={downloadUrl}
            download={downloadName}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <Download className="h-4 w-4" />
            {hi ? `डाउनलोड करें (${downloadName})` : `Download ${downloadName}`}
          </a>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {hi ? "नई फ़ाइल प्रोसेस करें" : "Process another file"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={files.length === 0 || status === "uploading" || status === "processing"}
          onClick={runConversion}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0f2744] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1e3a8a] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          {status === "uploading" || status === "processing" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          {status === "uploading"
            ? hi
              ? "अपलोड हो रहा है..."
              : "Uploading..."
            : status === "processing"
              ? hi
                ? "बैकग्राउंड में प्रोसेस हो रहा है..."
                : "Processing in background..."
              : hi
                ? "प्रोसेस शुरू करें"
                : "Start Processing"}
        </button>
      )}
    </div>
  );
}
